import { describe, it, before, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";

// --- Estado partilhado dos fakes -------------------------------------------
const state: any = {};

function matches(record: Record<string, any>, where: Record<string, any>): boolean {
  return Object.entries(where).every(([key, value]) => {
    if (key === "NOT") return !matches(record, value as Record<string, any>);
    if (value !== null && typeof value === "object") return false;
    if (value === null) return record[key] == null;
    return record[key] === value;
  });
}

function uniqueUserError(): Error {
  const err: any = new Error("Unique constraint failed on the fields: (`userId`)");
  err.code = "P2002";
  return err;
}

function resetState() {
  state.user = {
    id: "u1",
    name: "Ana",
    email: "ana@exemplo.com",
    phone: null,
    companyId: "c1",
    role: "user",
    accountType: "EMPREENDEDOR",
    plan: "FREE",
    isOwner: true,
  };
  state.companies = new Map<string, any>([
    ["c1", { id: "c1", name: "Empresa Origem", acquisitionCode: null }],
    ["c2", { id: "c2", name: "Empresa Alvo", acquisitionCode: "ABC123DEF456" }],
  ]);
  state.users = new Map<string, any>([
    [
      "u1",
      {
        id: "u1",
        name: "Ana",
        email: "ana@exemplo.com",
        phone: null,
        accountType: "EMPREENDEDOR",
        role: "user",
        plan: "FREE",
        tokenVersion: 1,
      },
    ],
  ]);
  state.employees = new Map<string, any>([
    [
      "e1",
      {
        id: "e1",
        companyId: "c1",
        userId: "u1",
        name: "Ana",
        email: "ana@exemplo.com",
        phone: null,
        position: "Dono",
        cargoId: "cargo-c1",
        isOwner: true,
        active: true,
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
    ],
    [
      "e2",
      {
        id: "e2",
        companyId: "c2",
        userId: "u2",
        name: "Bruno",
        email: "bruno@exemplo.com",
        phone: null,
        position: "Dono",
        cargoId: "cargo-c2",
        isOwner: true,
        active: true,
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
    ],
  ]);
  state.cargos = new Map<string, any>([
    ["cargo-c1", { id: "cargo-c1", companyId: "c1", name: "Dono", level: "owner", isDefault: false, active: true }],
    ["cargo-c2", { id: "cargo-c2", companyId: "c2", name: "Dono", level: "owner", isDefault: false, active: true }],
  ]);
  state.audits = [];
  state.token = null;
}

resetState();

const prismaMock: any = {
  company: {
    findUnique: async ({ where }: any) => {
      if (where.id) return state.companies.get(where.id) ?? null;
      if (where.acquisitionCode !== undefined) {
        if (where.acquisitionCode == null) return null;
        return (
          [...state.companies.values()].find((c) => c.acquisitionCode === where.acquisitionCode) ?? null
        );
      }
      return null;
    },
    update: async ({ where, data }: any) => {
      const company = state.companies.get(where.id);
      if (!company) throw new Error("Empresa não encontrada.");
      Object.assign(company, data);
      return company;
    },
    updateMany: async ({ where, data }: any) => {
      let count = 0;
      for (const company of state.companies.values()) {
        if (
          company.id === where.id &&
          (where.acquisitionCode === undefined || company.acquisitionCode === where.acquisitionCode)
        ) {
          Object.assign(company, data);
          count++;
        }
      }
      return { count };
    },
  },
  employee: {
    findFirst: async ({ where }: any) =>
      [...state.employees.values()].find((e) => matches(e, where)) ?? null,
    findUnique: async ({ where }: any) => {
      if (where.userId !== undefined) {
        return [...state.employees.values()].find((e) => e.userId === where.userId) ?? null;
      }
      if (where.id) return state.employees.get(where.id) ?? null;
      return null;
    },
    update: async ({ where, data }: any) => {
      const employee = state.employees.get(where.id);
      if (!employee) throw new Error("Funcionário não encontrado.");
      if (data.userId !== undefined && data.userId !== null) {
        const duplicate = [...state.employees.values()].find(
          (e) => e.id !== employee.id && e.userId === data.userId
        );
        if (duplicate) throw uniqueUserError();
      }
      Object.assign(employee, data);
      return employee;
    },
    updateMany: async ({ where, data }: any) => {
      let count = 0;
      for (const employee of state.employees.values()) {
        if (matches(employee, where)) {
          Object.assign(employee, data);
          count++;
        }
      }
      return { count };
    },
    create: async ({ data }: any) => {
      if (data.userId && [...state.employees.values()].some((e) => e.userId === data.userId)) {
        throw uniqueUserError();
      }
      const id = `e${state.employees.size + 1}`;
      const record = { id, active: true, createdAt: new Date(), ...data };
      state.employees.set(id, record);
      return record;
    },
  },
  cargo: {
    findFirst: async ({ where }: any) =>
      [...state.cargos.values()].find((c) => matches(c, where)) ?? null,
    upsert: async ({ where, update, create }: any) => {
      const key = where.companyId_name;
      const existing = [...state.cargos.values()].find(
        (c) => c.companyId === key.companyId && c.name === key.name
      );
      if (existing) {
        Object.assign(existing, update);
        return existing;
      }
      const id = `cargo-${state.cargos.size + 1}`;
      const record = { id, active: true, ...create };
      state.cargos.set(id, record);
      return record;
    },
  },
  user: {
    findUnique: async ({ where }: any) => state.users.get(where.id) ?? null,
    update: async ({ where, data }: any) => {
      const user = state.users.get(where.id);
      Object.assign(user, data);
      return user;
    },
  },
  $transaction: async (callback: any) => callback(prismaMock),
};

mock.module("@/lib/prisma", { namedExports: { prisma: prismaMock } });
mock.module("@/lib/auth", {
  namedExports: {
    getAuthUser: async () => state.user,
    signToken: async (payload: any) => {
      state.token = payload;
      return "token-de-teste";
    },
  },
});
mock.module("@/lib/audit", {
  namedExports: { logAction: async (...args: any[]) => void state.audits.push(args) },
});

let getAcquisition: typeof import("@/app/api/company/acquisition/route").GET;
let postAcquisition: typeof import("@/app/api/company/acquisition/route").POST;

before(async () => {
  ({ GET: getAcquisition, POST: postAcquisition } = await import(
    "@/app/api/company/acquisition/route"
  ));
});

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/company/acquisition", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("rota de aquisição de empresas", () => {
  beforeEach(() => resetState());

  describe("GET /api/company/acquisition", () => {
    it("exige autenticação", async () => {
      state.user = null;
      const res = await getAcquisition();
      assert.equal(res.status, 401);
    });

    it("só o dono pode ver o código", async () => {
      state.user = { ...state.user, isOwner: false };
      const res = await getAcquisition();
      assert.equal(res.status, 403);
    });
  });

  describe("POST generate", () => {
    it("só o dono pode gerar o código", async () => {
      state.user = { ...state.user, isOwner: false };
      const res = await postAcquisition(jsonRequest({ action: "generate" }));
      assert.equal(res.status, 403);
    });

    it("gera um código de 12 caracteres hexadecimais maiúsculos", async () => {
      const res = await postAcquisition(jsonRequest({ action: "generate" }));
      assert.equal(res.status, 200);
      const { code } = await res.json();
      assert.match(code, /^[0-9A-F]{12}$/);
      assert.equal(state.companies.get("c1").acquisitionCode, code);
      assert.equal(state.audits.length, 1);
    });
  });

  describe("POST redeem", () => {
    it("bloqueia funcionários que não são donos", async () => {
      state.user = { ...state.user, isOwner: false };
      const res = await postAcquisition(
        jsonRequest({ action: "redeem", code: "ABC123DEF456" })
      );
      assert.equal(res.status, 403);
    });

    it("rejeita código inválido", async () => {
      const res = await postAcquisition(jsonRequest({ action: "redeem", code: "NAOEXISTE" }));
      assert.equal(res.status, 404);
    });

    it("não permite adquirir a própria empresa", async () => {
      state.companies.get("c1").acquisitionCode = "SELFCODE1234";
      const res = await postAcquisition(jsonRequest({ action: "redeem", code: "SELFCODE1234" }));
      assert.equal(res.status, 400);
    });

    it("transfere a empresa mesmo quando o utilizador já tem registo de funcionário (Employee.userId único)", async () => {
      const res = await postAcquisition(
        jsonRequest({ action: "redeem", code: "abc123def456" })
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.deepEqual(body.company, { id: "c2", name: "Empresa Alvo" });
      assert.match(res.headers.get("set-cookie") ?? "", /ibplus_session=token-de-teste/);

      // Registo antigo na empresa de origem fica sem vínculo de login nem dono
      const oldEmployee = state.employees.get("e1");
      assert.equal(oldEmployee.userId, null);
      assert.equal(oldEmployee.isOwner, false);

      // O utilizador passa para a empresa adquirida
      assert.equal(state.users.get("u1").companyId, "c2");

      // O antigo dono perde o cargo
      assert.equal(state.employees.get("e2").isOwner, false);

      // Novo registo de dono na empresa adquirida, com cargo owner
      const newOwner = [...state.employees.values()].find(
        (e) => e.companyId === "c2" && e.userId === "u1"
      );
      assert.ok(newOwner);
      assert.equal(newOwner.isOwner, true);
      assert.equal(newOwner.cargoId, "cargo-c2");

      // Código consumido e sessão apontada para a empresa adquirida
      assert.equal(state.companies.get("c2").acquisitionCode, null);
      assert.equal(state.token.companyId, "c2");
      assert.equal(state.token.cargoLevel, "owner");
      assert.equal(state.audits.length, 1);
    });

    it("cria o cargo de dono quando a empresa adquirida não tem nenhum", async () => {
      state.cargos.delete("cargo-c2");
      state.employees.get("e2").cargoId = null;

      const res = await postAcquisition(
        jsonRequest({ action: "redeem", code: "ABC123DEF456" })
      );
      assert.equal(res.status, 200);

      const newOwner = [...state.employees.values()].find(
        (e) => e.companyId === "c2" && e.userId === "u1"
      );
      assert.ok(newOwner);
      const cargo = state.cargos.get(newOwner.cargoId);
      assert.ok(cargo);
      assert.equal(cargo.companyId, "c2");
      assert.equal(cargo.level, "owner");
    });
  });
});
