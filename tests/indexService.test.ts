import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { ensureGardenStorage, getConfigPath, resolveSettings } from "../src/core/indexService.js";

test("resolveSettings precedence: CLI > env > config > default", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "garden-test-"));
  try {
    await ensureGardenStorage(tempRoot);

    const configPath = getConfigPath(tempRoot);
    await fs.writeJson(configPath, { integrityCheckIntervalHours: 48 }, { spaces: 2 });

    delete process.env.GARDEN_INTEGRITY_CHECK_INTERVAL_HOURS;
    let settings = await resolveSettings({ rootOverride: tempRoot });
    assert.equal(settings.integrityCheckIntervalHours, 48);

    process.env.GARDEN_INTEGRITY_CHECK_INTERVAL_HOURS = "12";
    settings = await resolveSettings({ rootOverride: tempRoot });
    assert.equal(settings.integrityCheckIntervalHours, 12);

    settings = await resolveSettings({ rootOverride: tempRoot, cliIntegrityIntervalHours: 2 });
    assert.equal(settings.integrityCheckIntervalHours, 2);
  } finally {
    delete process.env.GARDEN_INTEGRITY_CHECK_INTERVAL_HOURS;
    await fs.remove(tempRoot);
  }
});
