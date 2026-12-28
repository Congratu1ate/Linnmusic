export interface DatabaseMigration {
  readonly version: number;
  readonly name: string;
  readonly upSql: string;
}

export interface DatabaseConnectionOptions {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password?: string;
  readonly database: string;
  readonly charset?: string;
}

export const DATABASE_MODULE_INFO = {
  packageName: '@linnmusic/database',
  engine: 'MySQL',
  owner: 'DeepSeek Harness (migrations require approval)',
  targetMilestone: 'M1',
  securityNote:
    'Never store plaintext OAuth tokens or platform secrets in MySQL; keep DB credentials in Main-only secure storage.',
} as const;
