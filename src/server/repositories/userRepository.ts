import type { AppDatabase } from '../db/sqlDatabase.js';
import type { PublicUser, UserRecord, UserRole } from '../types/domain.js';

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
  constructor(private readonly db: AppDatabase) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const { rows } = await this.db.query<RawUserRow>(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE LOWER(email) = LOWER(?)',
      [email.trim()]
    );
    const row = rows[0];

    return row ? mapUserRow(row) : null;
  }

  async findById(id: number): Promise<UserRecord | null> {
    const { rows } = await this.db.query<RawUserRow>(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?',
      [id]
    );
    const row = rows[0];

    return row ? mapUserRow(row) : null;
  }

  async countAdmins(): Promise<number> {
    const { rows } = await this.db.query<{ count: number | string }>(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin'"
    );
    return Number(rows[0]?.count ?? 0);
  }

  async create(params: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
  }): Promise<UserRecord> {
    const now = new Date().toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();
    const { rows } = await this.db.query<{ id: number }>(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [params.name.trim(), normalizedEmail, params.passwordHash, params.role, now]
    );

    const created = await this.findById(Number(rows[0]?.id));
    if (!created) {
      throw new Error('Failed to load newly created user');
    }
    return created;
  }
}
