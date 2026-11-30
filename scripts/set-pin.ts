// Sets a new sign-in PIN for someone in the LOCAL database, for trying the app on this computer.
// PINs are stored as one-way hashes, so an old PIN can never be read back; this sets a new one.
//
//   npm run set-pin                      lists everyone, their roles and whether they have a PIN
//   npm run set-pin -- "Ram Sharma" 482913
//
// It refuses to run unless DATABASE_URL points at this computer (localhost), so it can never change the live database.
import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../src/prisma";
import { pinInUse, weakPin, PIN_LENGTH } from "../src/auth";

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "postgres://x").hostname;
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    console.log(`Refused: DATABASE_URL points at ${host}, not this computer. Change PINs on the live app from Users & roles.`);
    return;
  }
  const [name, pin] = process.argv.slice(2);
  const people = await prisma.person.findMany({
    select: { id: true, full_name: true, active: true, pin_hash: true, person_role_person_id_back: { select: { role: true } } },
    orderBy: { full_name: "asc" },
  });

  if (!name) {
    console.log("Name | roles | PIN set?");
    for (const p of people) {
      const roles = p.person_role_person_id_back.map((r) => r.role).join(", ") || "no role";
      console.log(`${p.full_name} | ${roles} | ${p.pin_hash ? "yes" : "NO PIN"}${p.active ? "" : " | inactive"}`);
    }
    console.log(`\nTo set a PIN: npm run set-pin -- "Full Name" 123456   (${PIN_LENGTH} digits)`);
    return;
  }

  const matches = people.filter((p) => p.full_name.toLowerCase() === name.trim().toLowerCase());
  if (matches.length !== 1) {
    console.log(matches.length ? `${matches.length} people are called "${name}". Nothing changed.` : `Nobody called "${name}". Run "npm run set-pin" to see the names.`);
    return;
  }
  if (!pin || !new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) return console.log(`The PIN must be ${PIN_LENGTH} digits.`);
  const weak = weakPin(pin);
  if (weak) return console.log(weak);
  if (await pinInUse(pin, matches[0].id)) return console.log("Someone else already uses that PIN. Pick another.");

  await prisma.person.update({
    where: { id: matches[0].id },
    data: { pin_hash: await bcrypt.hash(pin, 10), token_version: { increment: 1 } },
  });
  const roles = matches[0].person_role_person_id_back.map((r) => r.role).join(", ") || "no role";
  console.log(`PIN set for ${matches[0].full_name} (${roles}). Sign in with it now.`);
}

main()
  .catch((e) => console.error("Nothing changed:", e instanceof Error ? e.message.split("\n").slice(-3).join(" ") : e))
  .finally(() => prisma.$disconnect());
