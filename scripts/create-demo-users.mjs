#!/usr/bin/env node
/**
 * Creates the demo accounts used for local authentication and role testing.
 *
 * Usage (never commit the password):
 *   node scripts/create-demo-users.mjs
 *
 * Requires:
 *   SUPABASE_URL                 e.g. http://127.0.0.1:54321
 *   SUPABASE_SERVICE_ROLE_KEY    local service role key
 *   DEMO_PASSWORD                password for every demo account
 *
 * The script is idempotent: existing users are reused, roles are upserted, and
 * the `on_auth_user_created` trigger creates the matching public.users and
 * user_profiles rows.
 */

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PASSWORD;

if (!url || !serviceKey || !password) {
  console.error(
    "Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or DEMO_PASSWORD.",
  );
  process.exit(1);
}

const SCHOOL_SLUG = "northfield";

const demoUsers = [
  { email: "admin@nextchapter.test", name: "Amara Okafor", role: "school_admin" },
  { email: "teacher@nextchapter.test", name: "Daniel Mensah", role: "teacher" },
  { email: "student@nextchapter.test", name: "Maya Sharma", role: "student" },
  { email: "parent@nextchapter.test", name: "Priya Sharma", role: "parent" },
  { email: "counsellor@nextchapter.test", name: "Ruth Adeyemi", role: "counsellor" },
  { email: "pending@nextchapter.test", name: "Nadia Khan", role: null },
];

function authHeaders(extra = {}) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function listUsers() {
  const response = await fetch(`${url}/auth/v1/admin/users?per_page=200`, {
    headers: authHeaders(),
  });

  if (!response.ok) {
    throw new Error(`List users failed: ${response.status} ${await response.text()}`);
  }

  const body = await response.json();
  return body.users ?? [];
}

async function createUser({ email, name }) {
  const [firstName, ...rest] = name.split(" ");

  const response = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { first_name: firstName, last_name: rest.join(" ") },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Create ${email} failed: ${response.status} ${text}`);
  }

  return response.json();
}

async function rest(path) {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    headers: authHeaders({ Prefer: "return=representation" }),
  });

  if (!response.ok) {
    throw new Error(`REST ${path} failed: ${response.status} ${await response.text()}`);
  }

  return response.json();
}

async function insert(table, rows) {
  const response = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: authHeaders({ Prefer: "return=minimal,resolution=merge-duplicates" }),
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    throw new Error(
      `Insert into ${table} failed: ${response.status} ${await response.text()}`,
    );
  }
}

async function main() {
  const [schools, roles] = await Promise.all([
    rest(`schools?select=id,slug&slug=eq.${SCHOOL_SLUG}`),
    rest("roles?select=id,key"),
  ]);

  const school = schools[0];

  if (!school) {
    throw new Error(
      `School "${SCHOOL_SLUG}" not found. Apply supabase/seed.sql first.`,
    );
  }

  const roleByKey = new Map(roles.map((role) => [role.key, role.id]));

  const existing = await listUsers();
  const byEmail = new Map(
    existing.map((user) => [user.email?.toLowerCase(), user.id]),
  );

  const assignments = [];

  for (const demo of demoUsers) {
    let userId = byEmail.get(demo.email);

    if (!userId) {
      const created = await createUser(demo);
      userId = created.id;
      byEmail.set(demo.email, userId);
      console.log(`created ${demo.email}`);
    } else {
      console.log(`reused  ${demo.email}`);
    }

    if (!demo.role) {
      continue;
    }

    const roleId = roleByKey.get(demo.role);

    if (!roleId) {
      throw new Error(`Role "${demo.role}" is missing from public.roles.`);
    }

    assignments.push({
      user_id: userId,
      role_id: roleId,
      school_id: school.id,
    });
  }

  if (assignments.length > 0) {
    // user_roles has a unique constraint per (user_id, role_id, school_id).
    for (const assignment of assignments) {
      const existingLink = await rest(
        `user_roles?select=id&user_id=eq.${assignment.user_id}&role_id=eq.${assignment.role_id}&school_id=eq.${school.id}`,
      );

      if (existingLink.length === 0) {
        await insert("user_roles", [assignment]);
      }
    }
  }

  // Link demo teacher auth account to the seeded teacher profile when present.
  const teacherUserId = byEmail.get("teacher@nextchapter.test");
  if (teacherUserId) {
    const teachers = await rest(
      `teachers?select=id,user_id&school_id=eq.${school.id}&employee_number=eq.NIS-T-014`,
    );
    const teacher = teachers[0];
    if (teacher && !teacher.user_id) {
      const response = await fetch(
        `${url}/rest/v1/teachers?id=eq.${teacher.id}&school_id=eq.${school.id}`,
        {
          method: "PATCH",
          headers: authHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ user_id: teacherUserId }),
        },
      );
      if (!response.ok) {
        throw new Error(
          `Link teacher failed: ${response.status} ${await response.text()}`,
        );
      }
      console.log("linked teacher profile");
    }
  }

  // Link demo parent auth account to the seeded guardian profile when present.
  const parentUserId = byEmail.get("parent@nextchapter.test");
  if (parentUserId) {
    const guardians = await rest(
      `guardians?select=id,user_id&school_id=eq.${school.id}&email=eq.priya.sharma@example.com`,
    );
    const guardian = guardians[0];
    if (guardian && !guardian.user_id) {
      const response = await fetch(
        `${url}/rest/v1/guardians?id=eq.${guardian.id}&school_id=eq.${school.id}`,
        {
          method: "PATCH",
          headers: authHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ user_id: parentUserId }),
        },
      );
      if (!response.ok) {
        throw new Error(
          `Link guardian failed: ${response.status} ${await response.text()}`,
        );
      }
      console.log("linked guardian profile");
    }
  }

  // Link demo student auth account to the seeded student profile when present.
  const studentUserId = byEmail.get("student@nextchapter.test");
  if (studentUserId) {
    const students = await rest(
      `students?select=id,user_id&school_id=eq.${school.id}&admission_number=eq.NIS-2026-0101`,
    );
    const student = students[0];
    if (student && !student.user_id) {
      const response = await fetch(
        `${url}/rest/v1/students?id=eq.${student.id}&school_id=eq.${school.id}`,
        {
          method: "PATCH",
          headers: authHeaders({ Prefer: "return=minimal" }),
          body: JSON.stringify({ user_id: studentUserId }),
        },
      );
      if (!response.ok) {
        throw new Error(
          `Link student failed: ${response.status} ${await response.text()}`,
        );
      }
      console.log("linked student profile");
    }
  }

  console.log(`\n${demoUsers.length} demo accounts ready on ${school.slug}.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
