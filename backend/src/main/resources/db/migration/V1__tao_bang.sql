create table users (
  id            bigint generated always as identity primary key,
  email         text not null unique,
  password_hash text not null,
  -- Tăng 1 sau mỗi lần ghi của người này. Số này cũng là phiên bản của mục vừa ghi.
  rev           bigint not null default 0,
  created_at    timestamptz not null default now()
);

create table docs (
  user_id    bigint not null references users(id) on delete cascade,
  key        text not null,
  -- null nghĩa là mục đã xóa. Giữ lại dòng để máy khác biết mà xóa theo.
  data       jsonb,
  version    bigint not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index docs_changes on docs (user_id, version);
