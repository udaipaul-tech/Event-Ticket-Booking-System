import type Database from 'better-sqlite3';
import type { PublicUser, UserRecord, UserRole } from '../types/domain';

interface RawUserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: RawUserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? COLLATE NOCASE')
      .get(email.trim().toLowerCase()) as RawUserRow | undefined;

    return row ? mapUserRow(row) : null;
  }

  findById(id: number): UserRecord | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as RawUserRow | undefined;

    return row ? mapUserRow(row) : null;
  }

  countAdmins(): number {
    const row = this.db
      .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'")
      .get() as { count: number };
    return row.count;
  }

  create(params: { name: string; email: string; passwordHash: string; role: UserRole }): UserRecord {
    const now = new Date().toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();
    const info = this.db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(params.name.trim(), normalizedEmail, params.passwordHash, params.role, now);

    const created = this.findById(Number(info.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load newly created user');
    }
    return created;
  }
}
