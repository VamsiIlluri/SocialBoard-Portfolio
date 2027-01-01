import { Response } from "express";
import zernio from "../config/zernio.js";
import { User } from "../models/User.js";
import { Account } from "../models/Account.js";
import { AuthRequest } from "../middlewares/authMiddlewware.js";

// Keep the provider client optional for local use.
const getOrCreateZernioProfile = async (
    client: NonNullable<typeof zernio>, user: AuthRequest["user"]
): Promise<string> => {
    if (user.zernioProfileId) return user.zernioProfileId;

    const result = await client.profiles.createProfile({
        body: { name: `${user.name || "SocialBoard"}'s workspace` },
        headers: { "Idempotency-Key": `socialboard-profile-${user._id}` },
    });
    const data = result.data as any;
    const profile = data?.profile || data;
    const id = profile?._id || profile?.id;
    if (!id) throw new Error("Zernio returned no profile ID.");
    await User.findByIdAndUpdate(user._id, { zernioProfileId: id });
    return id;
};

// Generate OAuth authorization URL
// GET /api/oauth/:platform/url
export const generateAuthUrl = async (req: AuthRequest, res: Response) : Promise<void>=> {
    try {
        const {platform} = req.params;
        if (!zernio) {
            res.status(503).json({ message: "Social account connections are disabled in this environment." });
            return;
        }
        const profileId = await getOrCreateZernioProfile(zernio, req.user);

        const origin = req.headers.origin;
        const redirectUrl = `${origin}/accounts`;

        const result = await zernio.connect.getConnectUrl({
            path: {platform: platform as any},
            query: {
                profileId,
                redirect_url: redirectUrl
            }
        })

        const data = result.data as any;

        const authUrl = data.authUrl;
        if(!authUrl){
            throw new Error("Zernio returned no authorization URL.")
        }

        res.json({url: authUrl})

    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error"})
    }
}

// Sync connected accounts from Zernio into MongoDB
// GET /api/oauth/sync
export const syncAccounts = async (req: AuthRequest, res: Response) : Promise<void>=>{
    try {
        if (!zernio) {
            res.status(503).json({ message: "Social account connections are disabled in this environment." });
            return;
        }
        const profileId = req.user.zernioProfileId;
        if (!profileId) {
            res.status(409).json({ message: "Connect an account before syncing." });
            return;
        }
        const result = await zernio.accounts.listAccounts({
            query: { profileId }
        })

        const data = result.data as any;
        const zernioAccounts: any[] = data?.accounts || (Array.isArray(data) ? data : []);
        const supportedPlatforms = ["twitter", "linkedin", "facebook", "instagram"];
        const syncedAccounts = [];

        for(const zAccount of zernioAccounts){
            const zid = zAccount._id || zAccount.id;
            const owner = zAccount.profileId?._id ?? zAccount.profileId;
            if (!zid || owner !== profileId) continue;

            const rawPlatform = (zAccount.platform || zAccount.type || "").toLowerCase();
            const normalizedPlatform = supportedPlatforms.find((p)=>rawPlatform.includes(p));

            if(!normalizedPlatform){
                console.log(`Skipping unsupported platform: "${rawPlatform}"`);
                continue;
            }

            const account = await Account.findOneAndUpdate(
                {user: req.user._id, zernioAccountId: zid},
                {
                    user: req.user._id,
                    platform: normalizedPlatform,
                    handle: zAccount.username || zAccount.displayName || zAccount.name || zAccount.handle || "Unknown",
                    zernioAccountId: zid,
                    status: "connected",
                    avatarUrl: zAccount.profilePicture || zAccount.avatarUrl || zAccount.picture || zAccount.profile_image_url,
                },
                {upsert: true, returnDocument: 'after'}
            )
            syncedAccounts.push({ platform: normalizedPlatform, id: account?._id })
        }
        res.json(syncedAccounts)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}