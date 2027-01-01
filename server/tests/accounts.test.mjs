import assert from "node:assert/strict";
import test from "node:test";

// Construct the optional client in this test process only. Replace provider calls.
process.env.ZERNIO_API_KEY = "test";
const { default: provider } = await import("../config/zernio.ts");
const { Account } = await import("../models/Account.ts");
const { User } = await import("../models/User.ts");
const { syncAccounts, generateAuthUrl } = await import("../controllers/socialAuthController.ts");

test("connect creates a profile for the requesting user and reuses it", async t => {
    const create = t.mock.method(provider.profiles, "createProfile", async () =>
        ({ data: { profile: { _id: "own" } } }));
    const update = t.mock.method(User, "findByIdAndUpdate", async () => {});
    const connect = t.mock.method(provider.connect, "getConnectUrl", async () =>
        ({ data: { authUrl: "https://example.org/connect" } }));
    const req = { user: { _id: "user" }, params: { platform: "linkedin" }, headers: { origin: "http://localhost:5173" } };
    const res = { json(body) { this.body = body; } };
    await generateAuthUrl(req, res);
    assert.deepEqual(update.mock.calls[0].arguments, ["user", { zernioProfileId: "own" }]);
    req.user.zernioProfileId = "own";
    await generateAuthUrl(req, res);
    assert.equal(create.mock.callCount(), 1);
    assert.equal(connect.mock.callCount(), 2);
    assert.equal(connect.mock.calls[1].arguments[0].query.profileId, "own");
});

test("sync skips accounts outside the signed-in user's profile", async t => {
    const list = t.mock.method(provider.accounts, "listAccounts", async () => ({
        data: { accounts: [
            { _id: "other", profileId: "another", platform: "facebook" },
            { _id: "unknown", platform: "twitter" },
            { _id: "mine", profileId: { _id: "own" }, platform: "linkedin" },
        ] },
    }));
    const save = t.mock.method(Account, "findOneAndUpdate", async () => ({ _id: "stored" }));
    const res = { json(body) { this.body = body; } };
    await syncAccounts({ user: { _id: "user", zernioProfileId: "own" } }, res);
    assert.equal(list.mock.calls[0].arguments[0].query.profileId, "own");
    assert.equal(save.mock.callCount(), 1);
    assert.deepEqual(save.mock.calls[0].arguments[0], { user: "user", zernioAccountId: "mine" });
    assert.deepEqual(res.body, [{ platform: "linkedin", id: "stored" }]);
});
