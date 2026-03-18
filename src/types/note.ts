export type NoteFrontmatter = {
  id: string;
  title: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type ParsedNote = {
  frontmatter: NoteFrontmatter;
  content: string;
  links: string[];
  bodyTags: string[];
  filePath: string;
};

export type IndexEntry = {
  id: string;
  title: string;
  tags: string[];
  links: string[];
  filePath: string;
  createdAt: string;
  updatedAt: string;
  lastAccessedAt?: string;
};

export type GardenConfig = {
  integrityCheckIntervalHours?: number;
};

export type IndexMetadata = {
  lastCheckedAt?: string;
};

export type GardenIndex = {
  metadata: IndexMetadata;
  entries: Record<string, IndexEntry>;
};

export type ResolvedSettings = {
  integrityCheckIntervalHours: number;
};

export type RepairResult = {
  scanned: number;
  fixed: number;
  orphaned: number;
  missing: number;
  diagnostics: string[];
};
