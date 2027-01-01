import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { Account } from "../models/Account.js";
import zernio from "../config/zernio.js";


// Get all accounts
// GET /api/accounts
export const getAccounts = async (req: AuthRequest, res: Response) : Promise<void> =>{
    try {
        const accounts = await Account.find({ user: req.user._id }).select("-accessToken -refreshToken")
        res.json(accounts)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}

// Add account
// POST /api/accounts
export const addAccount = async (req: AuthRequest, res: Response) : Promise<void> =>{
    try {
        const {platform, handle, avatarUrl} = req.body;

        const account = await Account.create({user: req.user._id, platform, handle, avatarUrl });
        res.status(201).json(account)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}

// Disconnect account
// DELETE /api/accounts/:id
export const disconnectAccount = async (req: AuthRequest, res: Response) : Promise<void> =>{
    try {
        const account = await Account.findOne({_id: req.params.id, user: req.user._id});
        if(!account){
            res.status(404).json({ message: "Account not found" });
            return;
        }
        if(account.zernioAccountId){
            if (!zernio) {
                res.status(503).json({ message: "Social account connections are disabled in this environment." });
                return;
            }
            try {
                await zernio.accounts.deleteAccount({path: {accountId: account.zernioAccountId}})
            } catch (error: any) {
                 res.status(500).json({ message: error?.response?.data?.message || error?.message });
                 return
            }
        }
        await account.deleteOne()
        res.json({ message: "Account disconnected successfully" })
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}