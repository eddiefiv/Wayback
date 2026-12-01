const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { once } = require("node:events");
const app = require("../server");

let server;

async function getServerUrl(path) {
    if (!server) {
        server = app.listen(0);
        await once(server, "listening");
    }

    return `http://127.0.0.1:${server.address().port}${path}`;
}

test("community notifications endpoint requires authentication", async () => {
    const response = await fetch(await getServerUrl("/api/notifications/mine"));

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
        error: "Authentication is required."
    });
});

test("staff matches endpoint is registered and requires authentication", async () => {
    const response = await fetch(await getServerUrl("/api/items/matches/staff"));

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
        error: "Authentication is required."
    });
});

after(() => {
    if (server) {
        server.close();
    }
});
