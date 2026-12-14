-- Migration bổ sung bảng AdminRoles (vai trò & ma trận phân quyền quản trị) và cột Users.AdminRoleId
CREATE TABLE IF NOT EXISTS "AdminRoles" (
    "Id" uuid PRIMARY KEY,
    "Code" character varying(50) NOT NULL,
    "Name" character varying(120) NOT NULL,
    "Description" character varying(500),
    "IsActive" boolean NOT NULL DEFAULT true,
    "IsSystem" boolean NOT NULL DEFAULT false,
    "PermissionsJson" text NOT NULL DEFAULT '{}',
    "CreatedAt" timestamp with time zone NOT NULL DEFAULT NOW(),
    "UpdatedAt" timestamp with time zone
);

CREATE UNIQUE INDEX IF NOT EXISTS "IX_AdminRoles_Code" ON "AdminRoles" ("Code");

ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "AdminRoleId" uuid REFERENCES "AdminRoles"("Id") ON DELETE SET NULL;

INSERT INTO "AdminRoles" ("Id", "Code", "Name", "Description", "IsActive", "IsSystem", "PermissionsJson", "CreatedAt")
VALUES (
    '33333333-3333-3333-3333-333333333333',
    'ROLE_SUPERADMIN',
    'Quản trị viên hệ thống',
    'Toàn quyền truy cập và vận hành tất cả phân hệ quản trị DAFL Admin.',
    true,
    true,
    '{"admin_users":["view","detail","create","edit","delete"],"admin_roles":["view","detail","create","edit","delete"],"audit_logs":["view"],"orders":["view","detail","edit"],"returns":["view","detail","edit"],"promotions":["view","detail","create","edit","delete"],"products":["view","detail","create","edit","delete"],"categories":["view","detail","create","edit","delete"],"reviews":["view","detail","delete"],"customers":["view","detail","edit"],"membership":["view","edit"],"dashboard":["view"]}',
    NOW()
)
ON CONFLICT ("Code") DO NOTHING;

UPDATE "Users"
SET "AdminRoleId" = '33333333-3333-3333-3333-333333333333'
WHERE ("Role" = 'SuperAdmin' OR "Role" = 'Admin') AND "AdminRoleId" IS NULL;
