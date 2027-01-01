
import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import { cloudinary } from "../config/cloudinary.js";
import { Generation } from "../models/Generation.js";
import { Post, postPlatforms } from "../models/Post.js";

// Gemini model configuration
// Must be a model available to your API key.
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Helper to poll Leonardo.ai
const pollLeonardoJob = async (
    generationId: string,
    apiKey: string
): Promise<string> => {
    const maxRetries = 20;
    const delay = 5000;

    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await axios.get(
                `https://cloud.leonardo.ai/api/rest/v1/generations/${generationId}`,
                {
                    headers: {
                        accept: "application/json",
                        authorization: `Bearer ${apiKey}`,
                    },
                }
            );

            const generation = response.data.generations_by_pk;

            if (generation.status === "COMPLETE") {
                if (
                    generation.generated_images &&
                    generation.generated_images.length > 0
                ) {
                    return generation.generated_images[0].url;
                }

                throw new Error(
                    "Generation complete but no images found."
                );
            }

            if (generation.status === "FAILED") {
                throw new Error("Leonardo.ai generation failed.");
            }
        } catch (err: any) {
            console.error(
                "Leonardo polling error:",
                err?.response?.data || err.message
            );
        }

        await new Promise((resolve) =>
            setTimeout(resolve, delay)
        );
    }

    throw new Error("Leonardo.ai generation timed out.");
};

// Generate post
// POST /api/posts/generate
export const generatePost = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { prompt, tone, generateImage } = req.body;

        if (typeof prompt !== "string" || !prompt.trim()) {
            res.status(400).json({
                message: "A valid prompt is required.",
            });
            return;
        }

        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            res.status(400).json({
                message:
                    "Gemini API Key is missing. Please add it to your server/.env file.",
            });
            return;
        }

        const ai = new GoogleGenAI({ apiKey });

        // Generate text using Gemini
        console.log("Starting Gemini text generation...");
        console.log("Using model:", GEMINI_MODEL);

        let textResponse;

        try {
            textResponse = await ai.models.generateContent({
                model: GEMINI_MODEL,
                contents: `
Generate a social media post based on this prompt:

"${prompt}"

Tone: ${tone || "Professional"}

Requirements:
1. Write engaging social media content.
2. Use the requested tone.
3. Include relevant hashtags.
4. Generate a descriptive image prompt.
5. Return valid JSON containing:
   - "content": the social media post
   - "imagePrompt": a descriptive image generation prompt
`,
                config: {
                    responseMimeType: "application/json",
                },
            });

            console.log("Gemini text generation successful.");
        } catch (error: any) {
            console.error("Gemini API error:", error?.message);

            let errorMessage = error?.message || "Gemini API failed";
            let errorCode = 500;

            try {
                const parsedError = JSON.parse(errorMessage);

                if (parsedError.error) {
                    errorMessage =
                        parsedError.error.message || errorMessage;
                    errorCode = parsedError.error.code || 500;
                }
            } catch {
                // Keep original error message
            }

            res.status(errorCode === 404 ? 502 : 500).json({
                message: "Gemini text generation failed.",
                model: GEMINI_MODEL,
                error: errorMessage,
            });
            return;
        }

        // Parse Gemini response
        let content = "";
        let imagePrompt = prompt;

        try {
            const rawText = textResponse.text || "{}";

            const data = JSON.parse(rawText);

            content = data.content || "";
            imagePrompt = data.imagePrompt || prompt;
        } catch (error) {
            console.error(
                "Failed to parse Gemini JSON response:",
                error
            );

            content = textResponse.text || "";
            imagePrompt = prompt;
        }

        if (typeof content !== "string" || !content.trim()) {
            res.status(502).json({
                message: "Gemini returned empty post content.",
            });
            return;
        }

        // Generate image using Leonardo.ai
        let mediaUrl = "";

        if (generateImage === true) {
            console.log("Image generation requested.");

            try {
                const leonardoKey =
                    process.env.LEONARDO_API_KEY;

                if (leonardoKey && process.env.CLOUDINARY_CLOUD_NAME &&
                    process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
                    console.log(
                        "Starting Leonardo.ai image generation..."
                    );

                    const leoResponse = await axios.post(
                        "https://cloud.leonardo.ai/api/rest/v2/generations",
                        {
                            public: false,
                            model: "gpt-image-2",
                            parameters: {
                                quality: "LOW",
                                prompt: imagePrompt,
                                quantity: 1,
                                width: 1024,
                                height: 1024,
                                prompt_enhance: "OFF",
                            },
                        },
                        {
                            headers: {
                                accept: "application/json",
                                authorization: `Bearer ${leonardoKey}`,
                                "content-type": "application/json",
                            },
                        }
                    );

                    // Leonardo v2 returns the generation ID at the top level.
                    console.log("Leonardo create response:", leoResponse.data);

                    const generationId = leoResponse.data?.generationId;

                    if (typeof generationId !== "string" || !generationId.trim()) {
                        throw new Error("Leonardo API response is missing generationId.");
                    }

                    console.log(
                        "Leonardo generation ID:",
                        generationId
                    );

                    const tempUrl = await pollLeonardoJob(
                        generationId,
                        leonardoKey
                    );

                    console.log(
                        "Leonardo image generated successfully."
                    );

                    // Upload image to Cloudinary
                    const uploadResult =
                        await cloudinary.uploader.upload(
                            tempUrl,
                            {
                                folder: "ai-generations",
                            }
                        );

                    mediaUrl = uploadResult.secure_url;

                    console.log(
                        "Image uploaded to Cloudinary successfully."
                    );
                } else {
                    console.warn(
                        "Image services are not configured. Saving the caption only."
                    );
                }
            } catch (error: any) {
                console.error(
                    "Image generation failed:",
                    error?.response?.data || error.message
                );
            }
        }

        // Save generation to MongoDB
        console.log("Saving generated post to MongoDB...");

        const generation = await Generation.create({
            user: req.user._id,
            prompt,
            content,
            mediaUrl,
            mediaType: mediaUrl ? "image" : undefined,
            tone,
        });

        console.log("Post generation saved successfully.");
        console.log("Generation ID:", generation._id);

        res.json(generation);
    } catch (error: any) {
        console.error(
            "Generate post controller error:",
            error?.response?.data || error.message
        );

        res.status(500).json({
            message: error?.message || "Server error",
        });
    }
};

// Get generations
// GET /api/posts/generations
export const getGenerations = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const generations = await Generation.find({
            user: req.user._id,
        }).sort({
            createdAt: -1,
        });

        res.json(generations);
    } catch (error: any) {
        console.error("Get generations error:", error);

        res.status(500).json({
            message: error?.message || "Server error",
        });
    }
};

// Get posts
// GET /api/posts
export const getPosts = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const posts = await Post.find({
            user: req.user._id,
        });

        res.json(posts);
    } catch (error: any) {
        console.error("Get posts error:", error);

        res.status(500).json({
            message: error?.message || "Server error",
        });
    }
};

// Schedule post
// POST /api/posts
export const schedulePost = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const {
            content,
            platforms,
            scheduledFor,
        } = req.body;

        // Parse platforms from FormData
        let parsedPlatforms = platforms;

        if (typeof platforms === "string") {
            try {
                parsedPlatforms = JSON.parse(platforms);
            } catch {
                parsedPlatforms = platforms.split(",");
            }
        }

        if (typeof content !== "string" || !content.trim() ||
            !Array.isArray(parsedPlatforms) || !parsedPlatforms.length ||
            !parsedPlatforms.every(p => postPlatforms.includes(p))) {
            res.status(400).json({ message: "Enter a caption and choose valid channels." });
            return;
        }
        if (typeof scheduledFor !== "string" || !(Date.parse(scheduledFor) > Date.now())) {
            res.status(400).json({ message: "Select a date and time in the future." });
            return;
        }
        if (parsedPlatforms.some(p => p.startsWith("instagram")) && !req.file && !req.body.mediaUrl) {
            res.status(400).json({ message: "Instagram requires an image or video." });
            return;
        }

        let mediaUrl: string | undefined =
            req.body.mediaUrl;

        let mediaType: "image" | "video" | undefined =
            req.body.mediaType;

        // Upload attached media to Cloudinary
        if (req.file) {
            const result = await new Promise<any>(
                (resolve, reject) => {
                    const stream =
                        cloudinary.uploader.upload_stream(
                            {
                                resource_type: "auto",
                                folder: "social-scheduler",
                            },
                            (error, result) => {
                                if (error) {
                                    reject(error);
                                } else {
                                    resolve(result);
                                }
                            }
                        );

                    stream.end(req.file!.buffer);
                }
            );

            mediaUrl = result.secure_url;

            mediaType =
                result.resource_type === "video"
                    ? "video"
                    : "image";
        }

        const post = await Post.create({
            user: req.user._id,
            content,
            platforms: parsedPlatforms,
            mediaUrl,
            mediaType,
            scheduledFor,
            status: "scheduled",
        });

        res.status(201).json(post);
    } catch (error: any) {
        console.error("Schedule post error:", error);

        res.status(500).json({
            message: error?.message || "Server error",
        });
    }
};
