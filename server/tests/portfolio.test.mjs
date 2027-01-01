import assert from "node:assert/strict";
import test from "node:test";
import axios from "axios";

// The Node test runner isolates each test file in its own process.
delete process.env.ZERNIO_API_KEY;
delete process.env.GEMINI_API_KEY;
delete process.env.GOOGLE_GENAI_USE_VERTEXAI;
const { generatePost } = await import("../controllers/postController.ts");
const { Generation } = await import("../models/Generation.ts");
const { generateAuthUrl, syncAccounts } = await import("../controllers/socialAuthController.ts");

function response() {
    return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
}

test("social connections are optional and return 503 when disabled", async () => {
    for (const handler of [generateAuthUrl, syncAccounts]) {
        const res = response();
        await handler({ params: { platform: "linkedin" } }, res);
        assert.equal(res.statusCode, 503);
    }
});

test("empty prompts and missing Gemini configuration fail before generation", async () => {
    for (const [prompt, message] of [["   ", /valid prompt/], ["Draft a post", /Gemini API Key/]]) {
        const res = response();
        await generatePost({ body: { prompt } }, res);
        assert.equal(res.statusCode, 400);
        assert.match(res.body.message, message);
    }
});

for (const [scenario, generateImage, configured, attempts] of [
    ["text only", false, true, 0],
    ["string instead of explicit opt-in", "true", true, 0],
    ["missing media storage", true, false, 0],
    ["image provider failure", true, true, 1],
]) {
    test("saves the caption with " + scenario, async (t) => {
        Object.assign(process.env, {
            GEMINI_API_KEY: "test",
            LEONARDO_API_KEY: "test",
            CLOUDINARY_CLOUD_NAME: "test",
            CLOUDINARY_API_KEY: "test",
            CLOUDINARY_API_SECRET: configured ? "test" : "",
        });
        const caption = "A new draft";
        const text = JSON.stringify({ content: caption, imagePrompt: "Skyline" });
        const gemini = t.mock.method(globalThis, "fetch", async () =>
            Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] } }] })
        );
        const image = t.mock.method(axios, "post", async () => {
            throw new Error("Simulated image failure");
        });
        const save = t.mock.method(Generation, "create", async data => ({ ...data, _id: "draft" }));
        const res = response();
        await generatePost({
            body: { prompt: "A short update", tone: "Professional", generateImage },
            user: { _id: "author" },
        }, res);
        assert.equal(gemini.mock.callCount(), 1);
        assert.equal(image.mock.callCount(), attempts);
        assert.equal(save.mock.callCount(), 1);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.user, "author");
        assert.equal(res.body.content, caption);
        assert.ok(!res.body.mediaUrl);
    });
}

const { schedulePost } = await import("../controllers/postController.ts");
const { Post } = await import("../models/Post.ts");
const entry = {
    content: "Reviewed caption",
    platforms: ["linkedin"],
    scheduledFor: new Date(Date.now() + 86400000).toISOString(),
};

test("invalid queue entries are rejected before storage", async t => {
    const save = t.mock.method(Post, "create", async data => data);
    for (const change of [
        { content: " " }, { platforms: [] }, { platforms: ["unknown"] },
        { platforms: ["instagram"] }, { scheduledFor: "invalid" }, { scheduledFor: "2000-01-01" },
    ]) {
        const res = response();
        await schedulePost({ body: { ...entry, ...change }, user: { _id: "author" } }, res);
        assert.equal(res.statusCode, 400);
    }
    assert.equal(save.mock.callCount(), 0);
});

test("both composer and form submissions enter the queue, never marked published", async t => {
    const save = t.mock.method(Post, "create", async data => data);
    for (const platforms of [entry.platforms, JSON.stringify(entry.platforms)]) {
        const res = response();
        await schedulePost({
            body: { ...entry, platforms, status: "published" },
            user: { _id: "author" },
        }, res);
        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.body.platforms, ["linkedin"]);
        assert.equal(res.body.status, "scheduled");
        assert.equal(res.body.content, entry.content);
    }
    assert.equal(save.mock.callCount(), 2);
});
