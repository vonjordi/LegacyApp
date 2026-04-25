// SQLite schema for the on-device store. Every row is account-scoped via
// account_id (Supabase auth user id) so the same device can host multiple
// signed-in users without their data leaking across accounts.
//
// Schema migrations are append-only: each entry is run exactly once, in order,
// and the highest-applied version is recorded in schema_meta.

export const SCHEMA_MIGRATIONS: ReadonlyArray<{ version: number; sql: string }> = [
  {
    version: 1,
    sql: `
      create table if not exists schema_meta (
        key   text primary key,
        value text not null
      );

      create table if not exists stories (
        id              text primary key,
        account_id      text not null,
        title           text not null,
        content         text not null default '',
        template_id     text,
        status          text not null,
        customizations  text not null,
        word_count      integer not null default 0,
        created_at      text not null,
        updated_at      text not null,
        last_edited_at  text not null
      );
      create index if not exists idx_stories_account on stories(account_id);
      create index if not exists idx_stories_account_updated
        on stories(account_id, updated_at desc);

      create table if not exists story_photos (
        id          text primary key,
        story_id    text not null references stories(id) on delete cascade,
        account_id  text not null,
        rel_path    text not null,
        caption     text,
        ord         integer not null
      );
      create index if not exists idx_photos_story on story_photos(story_id);
      create index if not exists idx_photos_account on story_photos(account_id);
    `,
  },
];

export const CURRENT_SCHEMA_VERSION =
  SCHEMA_MIGRATIONS[SCHEMA_MIGRATIONS.length - 1].version;
