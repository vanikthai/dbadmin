import { registerInitializer, runInitializers } from "./initializer.js";
import { initDatabase } from "../config/database.js";
import { DATABASES } from "../config/constants.js";
import { notify } from "./notifier.js";

import { initProgramRegistrySchema } from "../database/schema/SYSTEM/program_registry.js";

import { initTables as initJS5Tables } from "../database/schema/JS5_DBADMIN/inittables.js";
import { initTables as initAPP3Tables } from "../database/schema/APP3/inittables.js";
import { initTables as initAPP4Tables } from "../database/schema/APP4/inittables.js";
import { initTables as initAPP5Tables } from "../database/schema/APP5/inittables.js";
import { initTables as initAPP6Tables } from "../database/schema/APP6/inittables.js";
import { initTables as initAPP7Tables } from "../database/schema/APP7/inittables.js";

export async function bootstrap() {
  /**
   * 1️⃣ Register infrastructure
   */
  registerInitializer("Database", initDatabase);

  /**
   * 2️⃣ Run infrastructure
   */
  await runInitializers(notify);

  /**
   * 3️⃣ Ensure system registry
   */
  await initProgramRegistrySchema();

  /**
   * 4️⃣ Initialize program schemas
   */
  const programs = [
    {
      name: "JS5_DBADMIN",
      fn: initJS5Tables,
      db: DATABASES.JS5_DBADMIN,
    },
    {
      name: "APP3",
      fn: initAPP3Tables,
      db: DATABASES.APP3,
    },
    {
      name: "APP4",
      fn: initAPP4Tables,
      db: DATABASES.APP4,
    },
    {
      name: "APP5",
      fn: initAPP5Tables,
      db: DATABASES.APP5,
    },
    {
      name: "APP6",
      fn: initAPP6Tables,
      db: DATABASES.APP6,
    },
    {
      name: "APP7",
      fn: initAPP7Tables,
      db: DATABASES.APP7,
    },
  ];

  for (const program of programs) {
    notify({
      type: "info",
      code: "BOOTSTRAP_PROGRAM_INIT",
      message: `Initializing ${program.name} schema`,
      data: { database: program.db },
      target: "all",
    });

    await program.fn(program.db);
  }

  notify({
    type: "success",
    code: "BOOTSTRAP_COMPLETE",
    message: "System bootstrap completed successfully",
    target: "all",
  });
}
