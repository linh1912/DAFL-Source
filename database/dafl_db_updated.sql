--
-- PostgreSQL database dump
--

\restrict SRNQw9BT2JndzZtmQ1M3lRpUjyRpy4zYFTasWFoBUn9qGdrrD8F77DxejlLJyJC

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: AdminRoles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AdminRoles" (
    "Id" uuid NOT NULL,
    "Code" character varying(50) DEFAULT ''::character varying NOT NULL,
    "CreatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    "Description" character varying(500),
    "IsActive" boolean DEFAULT false NOT NULL,
    "IsSystem" boolean DEFAULT false NOT NULL,
    "Name" character varying(120) DEFAULT ''::character varying NOT NULL,
    "PermissionsJson" text DEFAULT ''::text NOT NULL,
    "UpdatedAt" timestamp with time zone
);


--
-- Name: AuditLogs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AuditLogs" (
    "Id" uuid NOT NULL,
    "ActorId" uuid,
    "ActorEmail" text NOT NULL,
    "Action" character varying(100) NOT NULL,
    "EntityType" text,
    "EntityId" text,
    "OldValueJson" text,
    "NewValueJson" text,
    "IpAddress" text,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: CartItems; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."CartItems" (
    "Id" uuid NOT NULL,
    "CartId" uuid NOT NULL,
    "ProductId" uuid NOT NULL,
    "Quantity" integer NOT NULL,
    "UnitPrice" numeric(18,2) NOT NULL,
    "AddedAt" timestamp with time zone NOT NULL
);


--
-- Name: Carts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Carts" (
    "Id" uuid NOT NULL,
    "UserId" uuid,
    "SessionId" text,
    "CreatedAt" timestamp with time zone NOT NULL,
    "UpdatedAt" timestamp with time zone NOT NULL
);


--
-- Name: Categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Categories" (
    "Id" uuid NOT NULL,
    "Name" character varying(150) NOT NULL,
    "Slug" character varying(150) NOT NULL,
    "Description" text,
    "IconUrl" text,
    "IsActive" boolean NOT NULL,
    "SortOrder" integer NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: Evaluations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Evaluations" (
    "Id" uuid NOT NULL,
    "ProductId" uuid NOT NULL,
    "UserId" uuid,
    "UserName" text NOT NULL,
    "Rating" integer NOT NULL,
    "Comment" text NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "OrderId" uuid,
    "IsHidden" boolean DEFAULT false NOT NULL,
    "AdminReply" text,
    "AdminRepliedAt" timestamp with time zone
);


--
-- Name: MembershipTierConfigs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MembershipTierConfigs" (
    "Id" uuid NOT NULL,
    "Tier" character varying(20) NOT NULL,
    "MinSpent" numeric(18,2) NOT NULL,
    "SpendPerPoint" integer NOT NULL,
    "MaxPointsPercent" integer NOT NULL,
    "FreeShipThreshold" numeric(18,2),
    "SortOrder" integer NOT NULL
);


--
-- Name: NewsletterSubscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."NewsletterSubscriptions" (
    "Id" uuid NOT NULL,
    "Email" text NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: Notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Notifications" (
    "Id" uuid NOT NULL,
    "UserId" uuid,
    "Title" character varying(250) NOT NULL,
    "Message" text NOT NULL,
    "Type" text NOT NULL,
    "IsRead" boolean NOT NULL,
    "MetadataJson" text,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: OrderItems; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."OrderItems" (
    "Id" uuid NOT NULL,
    "OrderId" uuid NOT NULL,
    "ProductId" uuid NOT NULL,
    "ProductName" text NOT NULL,
    "ProductImageUrl" text,
    "UnitPrice" numeric(18,2) NOT NULL,
    "Quantity" integer NOT NULL
);


--
-- Name: OrderStatusHistories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."OrderStatusHistories" (
    "Id" uuid NOT NULL,
    "OrderId" uuid NOT NULL,
    "Status" integer NOT NULL,
    "PreviousStatus" integer,
    "ChangedByUserId" uuid,
    "Note" text NOT NULL,
    "Timestamp" timestamp with time zone NOT NULL
);


--
-- Name: Orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Orders" (
    "Id" uuid NOT NULL,
    "OrderCode" bigint NOT NULL,
    "OrderDisplayCode" text,
    "PaymentMethod" text NOT NULL,
    "ShippingFee" numeric(18,2) NOT NULL,
    "IdempotencyKey" text,
    "StockDeducted" boolean NOT NULL,
    "CancelReason" text,
    "CancelledAt" timestamp with time zone,
    "UserId" uuid,
    "CustomerName" text NOT NULL,
    "CustomerEmail" text NOT NULL,
    "CustomerPhone" text NOT NULL,
    "ShippingAddress" text NOT NULL,
    "ShipProvinceCode" text,
    "ShipProvinceName" text,
    "ShipDistrictCode" text,
    "ShipDistrictName" text,
    "ShipWardCode" text,
    "ShipWardName" text,
    "ShipDetailAddress" text,
    "ShipNote" text,
    "AddressBookId" uuid,
    "SubTotal" numeric(18,2) NOT NULL,
    "DiscountAmount" numeric(18,2) NOT NULL,
    "VoucherCode" text,
    "TotalAmount" numeric(18,2) NOT NULL,
    "PointsUsed" integer NOT NULL,
    "PointsDiscount" numeric(18,2) NOT NULL,
    "PointsEarned" integer NOT NULL,
    "FreeShipVoucherCode" text,
    "TrackingCode" text,
    "Carrier" text,
    "InternalNote" text,
    "DeliveredAt" timestamp with time zone,
    "CompletedAt" timestamp with time zone,
    "Status" integer NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "ExpiresAt" timestamp with time zone NOT NULL,
    "PayOSCheckoutUrl" text
);


--
-- Name: PasswordResetCodes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PasswordResetCodes" (
    "Id" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "CodeHash" text NOT NULL,
    "ExpiresAt" timestamp with time zone NOT NULL,
    "FailedAttempts" integer NOT NULL,
    "IsUsed" boolean NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: PaymentTransactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PaymentTransactions" (
    "Id" uuid NOT NULL,
    "OrderId" uuid NOT NULL,
    "OrderCode" bigint NOT NULL,
    "Amount" numeric(18,2) NOT NULL,
    "Status" text NOT NULL,
    "PayOSTransactionId" text,
    "Checksum" text,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: PointTransactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PointTransactions" (
    "Id" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "OrderId" uuid,
    "Type" character varying(20) NOT NULL,
    "Points" integer NOT NULL,
    "RemainingPoints" integer,
    "ExpiresAt" timestamp with time zone,
    "Reason" text,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: Products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Products" (
    "Id" uuid NOT NULL,
    "CategoryId" uuid NOT NULL,
    "Name" character varying(250) NOT NULL,
    "Slug" text NOT NULL,
    "Description" text NOT NULL,
    "Price" numeric(18,2) NOT NULL,
    "OriginalPrice" numeric(18,2),
    "Stock" integer NOT NULL,
    "ReservedStock" integer NOT NULL,
    "ImageUrl" text NOT NULL,
    "ImagesJson" text,
    "Rating" double precision NOT NULL,
    "ReviewCount" integer NOT NULL,
    "IsActive" boolean NOT NULL,
    "IsDeleted" boolean NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: PromotionUsages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PromotionUsages" (
    "Id" uuid NOT NULL,
    "VoucherId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "OrderId" uuid NOT NULL,
    "DiscountAmount" numeric(18,2) NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: RefundRecords; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."RefundRecords" (
    "Id" uuid NOT NULL,
    "ReturnRequestId" uuid NOT NULL,
    "OrderId" uuid NOT NULL,
    "Amount" numeric(18,2) NOT NULL,
    "Status" character varying(20) NOT NULL,
    "TransactionCode" text,
    "CreatedAt" timestamp with time zone NOT NULL,
    "RefundedAt" timestamp with time zone
);


--
-- Name: ReturnRequests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ReturnRequests" (
    "Id" uuid NOT NULL,
    "OrderId" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "ProductId" uuid NOT NULL,
    "ProductName" text NOT NULL,
    "Quantity" integer NOT NULL,
    "Reason" text NOT NULL,
    "Note" text,
    "Status" character varying(20) NOT NULL,
    "AdminNote" text,
    "CreatedAt" timestamp with time zone NOT NULL,
    "ResolvedAt" timestamp with time zone
);


--
-- Name: UserAddresses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."UserAddresses" (
    "Id" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "RecipientName" character varying(150) NOT NULL,
    "Phone" character varying(20) NOT NULL,
    "ProvinceCode" text NOT NULL,
    "ProvinceName" text NOT NULL,
    "DistrictCode" text NOT NULL,
    "DistrictName" text NOT NULL,
    "WardCode" text NOT NULL,
    "WardName" text NOT NULL,
    "DetailAddress" text NOT NULL,
    "Note" text,
    "IsDefault" boolean NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: UserExternalIdentities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."UserExternalIdentities" (
    "Id" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "Provider" character varying(30) NOT NULL,
    "ProviderUserId" character varying(150) NOT NULL,
    "Email" text,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Name: Users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Users" (
    "Id" uuid NOT NULL,
    "Email" character varying(150) NOT NULL,
    "PasswordHash" text,
    "FullName" character varying(150) NOT NULL,
    "PhoneNumber" character varying(20),
    "Address" text,
    "AvatarUrl" text,
    "Role" text NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "IsLocked" boolean NOT NULL,
    "TokenVersion" integer NOT NULL,
    "LastLoginAt" timestamp with time zone,
    "MembershipTier" character varying(20) DEFAULT 'Member'::character varying NOT NULL,
    "TotalSpent12m" numeric(18,2) NOT NULL,
    "BirthDate" timestamp with time zone,
    "BirthDateChangedAt" timestamp with time zone,
    "DefaultPaymentMethod" text,
    "AutoUsePoints" boolean NOT NULL,
    "EmailVerified" boolean NOT NULL,
    "EmailVerifiedAt" timestamp with time zone,
    "AdminRoleId" uuid
);


--
-- Name: Vouchers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Vouchers" (
    "Id" uuid NOT NULL,
    "Code" character varying(50) NOT NULL,
    "Description" text NOT NULL,
    "DiscountType" text NOT NULL,
    "DiscountValue" numeric(18,2) NOT NULL,
    "MinOrderAmount" numeric(18,2) NOT NULL,
    "MaxDiscountAmount" numeric(18,2),
    "ExpiryDate" timestamp with time zone,
    "IsActive" boolean NOT NULL,
    "MaxUses" integer,
    "UsedCount" integer NOT NULL,
    "StartDate" timestamp with time zone,
    "MaxUsesPerUser" integer,
    "MinTier" text,
    "ScopeType" text NOT NULL,
    "ScopeCategoryId" uuid,
    "ScopeProductIds" text,
    "Status" text NOT NULL,
    "DisabledReason" text,
    "OwnerUserId" uuid,
    "CreatedAt" timestamp with time zone NOT NULL
);


--
-- Data for Name: AdminRoles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."AdminRoles" ("Id", "Code", "CreatedAt", "Description", "IsActive", "IsSystem", "Name", "PermissionsJson", "UpdatedAt") FROM stdin;
33333333-3333-3333-3333-333333333333	ROLE_SUPERADMIN	2026-12-14 03:21:58.18048+00	Toàn quyền truy cập và vận hành tất cả phân hệ quản trị DAFL Admin.	t	t	Quản trị viên hệ thống	{"admin_users":["view","detail","create","edit","delete"],"admin_roles":["view","detail","create","edit","delete"],"audit_logs":["view"],"orders":["view","detail","edit"],"returns":["view","detail","edit"],"promotions":["view","detail","create","edit","delete"],"products":["view","detail","create","edit","delete"],"categories":["view","detail","create","edit","delete"],"reviews":["view","detail","delete"],"customers":["view","detail","edit"],"membership":["view","edit"],"dashboard":["view"]}	\N
ac8aad7d-883c-4d4f-b04e-21426ff8a60b	STORE_MANAGER	2026-12-14 07:05:58.064989+00	Xem Tổng quan, quản lý Đơn hàng, Trả hàng, Khuyến mãi, Sản phẩm, Danh mục, Đánh giá, xem Khách hàng. Hạn chế sửa quyền hệ thống	t	f	Vận hành bán hàng & sản phẩm	{"orders":["view","detail","edit"],"returns":["view","detail","edit"],"promotions":["view","detail","create","edit","delete"],"products":["view","detail","create","edit","delete"],"categories":["view","detail","create","edit","delete"],"reviews":["view","detail","delete"],"dashboard":["view"]}	\N
1374cb45-c86d-49af-aebc-68b9f4f615c6	ORDER_STAFF	2026-12-14 07:06:47.683288+00	Xem & cập nhật trạng thái Đơn hàng, xử lý yêu cầu Trả hàng, xem Khuyến mãi. Không xóa dữ liệu gốc hay sửa cấu hình hệ thống	t	f	Xử lý đơn & trả hàng	{"orders":["view","detail","edit"],"returns":["view","detail","edit"],"promotions":["view"]}	\N
\.


--
-- Data for Name: AuditLogs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."AuditLogs" ("Id", "ActorId", "ActorEmail", "Action", "EntityType", "EntityId", "OldValueJson", "NewValueJson", "IpAddress", "CreatedAt") FROM stdin;
3e8d4149-2a97-4180-80b1-e81dbd31f521	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_ROLE	AdminRole	d4381a29-5a1b-4415-ab47-64b2880ec2da	\N	{"Code":"ROLE_VERIFY_TMP","Name":"Verify Temp","IsActive":true}	::ffff:172.18.0.1	2026-12-14 03:22:13.847391+00
5d1e3461-17c5-4e6b-bd43-3481dc592960	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_ROLE	AdminRole	d4381a29-5a1b-4415-ab47-64b2880ec2da	\N	\N	::ffff:172.18.0.1	2026-12-14 03:22:13.963613+00
35712f2a-5744-4efa-91c6-0c77f89c1207	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PRODUCT	Product	e0b2813d-9c58-4459-a61f-81fff2fd52bd	\N	{"Name":"Son Tint L\\u00EC Romand Juicy Lasting","Price":130000,"Stock":1000}	::ffff:172.18.0.6	2026-12-14 07:01:52.981661+00
3cca7420-e6e1-447d-b7c6-c33ff181e7c8	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_ROLE	AdminRole	ac8aad7d-883c-4d4f-b04e-21426ff8a60b	\N	{"Code":"STORE_MANAGER","Name":"V\\u1EADn h\\u00E0nh b\\u00E1n h\\u00E0ng \\u0026 s\\u1EA3n ph\\u1EA9m","IsActive":true}	::ffff:172.18.0.6	2026-12-14 07:05:58.070987+00
40636431-d638-44fb-9c00-2308c671ed4a	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_ROLE	AdminRole	1374cb45-c86d-49af-aebc-68b9f4f615c6	\N	{"Code":"ORDER_STAFF","Name":"X\\u1EED l\\u00FD \\u0111\\u01A1n \\u0026 tr\\u1EA3 h\\u00E0ng","IsActive":true}	::ffff:172.18.0.6	2026-12-14 07:06:47.687374+00
44974b20-1181-4458-8227-1d6413eb2f56	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_ADMIN_USER	User	042a5427-7e23-413b-9722-19e6f875e843	\N	{"Email":"phamductung277@gmail.com","FullName":"Ph\\u1EA1m Th\\u1ECB Th\\u1EE7y Linh","AdminRoleId":"ac8aad7d-883c-4d4f-b04e-21426ff8a60b"}	::ffff:172.18.0.6	2026-12-14 07:08:37.357051+00
36877a43-65e6-4d55-a868-9bc0c91917fd	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_ADMIN_USER	User	042a5427-7e23-413b-9722-19e6f875e843	\N	{"FullName":"Ph\\u1EA1m Th\\u1ECB Th\\u1EE7y Linh","AdminRoleId":"ac8aad7d-883c-4d4f-b04e-21426ff8a60b","IsLocked":true}	::ffff:172.18.0.6	2026-12-14 07:08:47.863847+00
fdf024cb-c8dc-451b-9c7a-d7ab142ac791	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_ADMIN_USER	User	042a5427-7e23-413b-9722-19e6f875e843	\N	{"FullName":"Ph\\u1EA1m Th\\u1ECB Th\\u1EE7y Linh","AdminRoleId":"ac8aad7d-883c-4d4f-b04e-21426ff8a60b","IsLocked":false}	::ffff:172.18.0.6	2026-12-14 07:08:51.199155+00
824e9a61-d4c4-4f9d-b0a4-ea7508f228dc	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_MEMBERSHIP_CONFIG	MembershipTierConfig	\N	\N	[{"Tier":"Member","MinSpent":0,"SpendPerPoint":1000,"MaxPointsPercent":10,"FreeShipThreshold":null},{"Tier":"Silver","MinSpent":1000,"SpendPerPoint":50000,"MaxPointsPercent":15,"FreeShipThreshold":20000},{"Tier":"Gold","MinSpent":50000,"SpendPerPoint":100000,"MaxPointsPercent":20,"FreeShipThreshold":30000},{"Tier":"Diamond","MinSpent":100000,"SpendPerPoint":200000,"MaxPointsPercent":30,"FreeShipThreshold":0}]	::ffff:172.18.0.6	2026-12-14 07:10:59.004825+00
16c3b5bb-6fd9-4399-8e9f-4f33f351fe0a	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_ADJUST_POINTS	User	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	\N	{"Points":10,"Reason":"test"}	::ffff:172.18.0.6	2026-12-14 07:11:48.228539+00
10b71517-10e6-4804-953f-f0d35ce042db	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_MEMBERSHIP_CONFIG	MembershipTierConfig	\N	\N	[{"Tier":"Member","MinSpent":0,"SpendPerPoint":100,"MaxPointsPercent":10,"FreeShipThreshold":null},{"Tier":"Silver","MinSpent":100,"SpendPerPoint":2000,"MaxPointsPercent":15,"FreeShipThreshold":100},{"Tier":"Gold","MinSpent":2000,"SpendPerPoint":5000,"MaxPointsPercent":20,"FreeShipThreshold":200},{"Tier":"Diamond","MinSpent":5000,"SpendPerPoint":10000,"MaxPointsPercent":30,"FreeShipThreshold":0}]	::ffff:172.18.0.6	2026-12-14 07:12:29.253998+00
11b81c84-cbc0-4980-8b00-acb2fabbb476	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_ADJUST_POINTS	User	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	\N	{"Points":200,"Reason":"th\\u00EAm"}	::ffff:172.18.0.6	2026-12-14 07:12:49.707535+00
ab0dda94-fef1-42e6-a72c-a4e10c7fbf60	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	e0b2813d-9c58-4459-a61f-81fff2fd52bd	{"Name":"Son Tint L\\u00EC Romand Juicy Lasting","Price":130000.00,"Stock":1000,"IsActive":true}	{"Name":"Son Tint L\\u00EC Romand Juicy Lasting","Price":130000,"Stock":1000,"IsActive":false}	::ffff:172.18.0.6	2026-12-14 07:13:33.370104+00
72db722c-d8e3-4cd0-8a55-6e88c4653897	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_PRODUCT	Product	e0b2813d-9c58-4459-a61f-81fff2fd52bd	\N	{"IsDeleted":true}	::ffff:172.18.0.6	2026-12-14 07:13:37.512141+00
80e6a876-412e-4b52-8181-162ba7990de6	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DISABLE_PROMOTION	Voucher	4389653d-ffb2-4dde-bc5c-c61beeb79d1f	{"Status":"Active"}	{"Status":"Disabled","Reason":"T\\u1EAFt b\\u1EDFi qu\\u1EA3n tr\\u1ECB vi\\u00EAn."}	::ffff:172.18.0.6	2026-12-14 07:13:56.050581+00
740d3fa2-0924-40ad-8a74-c1fdd8cccc4a	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DISABLE_PROMOTION	Voucher	35277233-0726-4f8d-ae48-8afad533bae9	{"Status":"Active"}	{"Status":"Disabled","Reason":"T\\u1EAFt b\\u1EDFi qu\\u1EA3n tr\\u1ECB vi\\u00EAn."}	::ffff:172.18.0.6	2026-12-14 07:13:58.506426+00
6063cd6c-f05e-40c4-acc9-ca04e08dd15a	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PRODUCT	Product	c8fdc160-6956-421e-a079-b13057263f68	\N	{"Name":"San pham verify gia bang nhau","Price":150000,"Stock":10}	::ffff:172.18.0.5	2026-12-14 07:19:07.764015+00
c82ed855-a239-40ea-b2d8-4c21dc36ef45	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_PRODUCT	Product	c8fdc160-6956-421e-a079-b13057263f68	\N	{"IsDeleted":true}	::ffff:172.18.0.5	2026-12-14 07:19:07.856545+00
da5cde1d-161b-46e0-97b2-6dfac49d143b	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_CATEGORY	Category	c9f9702a-5b08-4021-8123-c53cae0e31cf	\N	{"Name":"M\\u1EB7t n\\u1EA1","IsActive":false}	::ffff:172.18.0.5	2026-12-14 07:25:54.798543+00
ce5ac6be-6b4b-4dc6-ae93-9b6483d9ed95	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_CATEGORY	Category	c9f9702a-5b08-4021-8123-c53cae0e31cf	\N	{"Name":"M\\u1EB7t n\\u1EA1","IsActive":true}	::ffff:172.18.0.5	2026-12-14 07:26:02.786415+00
f96ef0c1-dda1-4a0e-a90c-41c6c58fe148	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_CATEGORY	Category	171bd7a8-c061-4dfb-ad2b-655a61eeee9a	\N	{"Name":"D\\u1EE5ng c\\u1EE5 l\\u00E0m \\u0111\\u1EB9p","IsActive":false}	::ffff:172.18.0.5	2026-12-14 07:26:04.869423+00
ea0063eb-ba6e-474d-a6c9-c264c3943268	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PRODUCT	Product	83612b77-109a-4ef6-977e-f03b523a2967	\N	{"Name":"Son Tint L\\u00EC Romand Juicy Lasting","Price":130000,"Stock":1000}	::ffff:172.18.0.5	2026-12-14 07:30:52.992552+00
4ba485f1-cab0-401b-a9b6-12b44f1d027c	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PRODUCT	Product	b64fbbce-543d-4db6-942c-9d5f98e10b72	\N	{"Name":"Son D\\u01B0\\u1EE1ng Dior Collagen Addict Lip Maximizer","Price":200000,"Stock":1000}	::ffff:172.18.0.5	2026-12-14 07:33:49.016392+00
eb168f1e-6376-4281-87e9-31d3ae506f99	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PRODUCT	Product	9b7708e1-884c-4107-be84-a11044439d99	\N	{"Name":"Son D\\u01B0\\u1EE1ng Yves Saint Laurent YSL Loveshine Candy","Price":170000,"Stock":1000}	::ffff:172.18.0.5	2026-12-14 07:34:53.346942+00
76df6d76-667f-4975-8842-3af9da5894cf	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PRODUCT	Product	a9481419-b881-489f-849e-bf194d573a17	\N	{"Name":"Kem d\\u01B0\\u1EE1ng t\\u00E1i sinh t\\u1ED1i cao Valmont CREME MERVEILLEUSE VOTRE VISAGE","Price":250000,"Stock":1000}	::ffff:172.18.0.5	2026-12-14 07:36:39.73888+00
dd6758cc-5a2f-43f7-b617-1226c67536e8	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	b53b7326-aa8b-46af-9b40-ccea465e856e	{"Name":"N\\u01B0\\u1EDBc c\\u00E2n b\\u1EB1ng La Roche-Posay Effaclar Toner 200ml","Price":379000.00,"Stock":90,"IsActive":true}	{"Name":"N\\u01B0\\u1EDBc c\\u00E2n b\\u1EB1ng La Roche-Posay Effaclar Toner 200ml","Price":379000,"Stock":90,"IsActive":false}	::ffff:172.18.0.5	2026-12-14 07:37:22.479184+00
da6dd00c-06d5-4718-9bb1-b8c15bd36eb6	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_PRODUCT	Product	b53b7326-aa8b-46af-9b40-ccea465e856e	\N	{"IsDeleted":true}	::ffff:172.18.0.5	2026-12-14 07:37:25.053757+00
992f22b8-349b-4018-b5b6-2f700148a7e9	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	a9481419-b881-489f-849e-bf194d573a17	{"Name":"Kem d\\u01B0\\u1EE1ng t\\u00E1i sinh t\\u1ED1i cao Valmont CREME MERVEILLEUSE VOTRE VISAGE","Price":250000.00,"Stock":1000,"IsActive":true}	{"Name":"Kem d\\u01B0\\u1EE1ng t\\u00E1i sinh t\\u1ED1i cao Valmont CREME MERVEILLEUSE VOTRE VISAGE","Price":250000,"Stock":1000,"IsActive":false}	::ffff:172.18.0.5	2026-12-14 07:37:33.462012+00
3c281291-daa6-4ddd-8573-7c38cb7b7e13	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_PRODUCT	Product	a9481419-b881-489f-849e-bf194d573a17	\N	{"IsDeleted":true}	::ffff:172.18.0.5	2026-12-14 07:37:35.34636+00
b6f5f6f1-e105-42a1-b448-779ba457aed4	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	dee4cc1a-6d80-4905-ace1-5696c911920f	{"Name":"S\\u1EEFa r\\u1EEDa m\\u1EB7t La Roche-Posay Effaclar Purifying Gel","Price":319000.00,"Stock":0,"IsActive":false}	{"Name":"S\\u1EEFa r\\u1EEDa m\\u1EB7t La Roche-Posay Effaclar Purifying Gel","Price":319000,"Stock":1000,"IsActive":false}	::ffff:172.18.0.5	2026-12-14 07:39:00.091659+00
905e4837-7228-4e11-b240-5bcecd27daad	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	dee4cc1a-6d80-4905-ace1-5696c911920f	{"Name":"S\\u1EEFa r\\u1EEDa m\\u1EB7t La Roche-Posay Effaclar Purifying Gel","Price":319000.00,"Stock":1000,"IsActive":false}	{"Name":"S\\u1EEFa r\\u1EEDa m\\u1EB7t La Roche-Posay Effaclar Purifying Gel","Price":319000,"Stock":1000,"IsActive":true}	::ffff:172.18.0.5	2026-12-14 07:39:03.448646+00
3424c923-a642-44cf-b382-1945dd07ad34	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	9b7708e1-884c-4107-be84-a11044439d99	{"Name":"Son D\\u01B0\\u1EE1ng Yves Saint Laurent YSL Loveshine Candy","Price":170000.00,"Stock":0,"IsActive":false}	{"Name":"Son D\\u01B0\\u1EE1ng Yves Saint Laurent YSL Loveshine Candy","Price":170000,"Stock":0,"IsActive":true}	::ffff:172.18.0.5	2026-12-14 08:00:40.971472+00
df689e90-d7e2-4b38-9f08-d318d92c928d	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_PRODUCT	Product	dee4cc1a-6d80-4905-ace1-5696c911920f	{"Name":"S\\u1EEFa r\\u1EEDa m\\u1EB7t La Roche-Posay Effaclar Purifying Gel","Price":319000.00,"Stock":0,"IsActive":false}	{"Name":"S\\u1EEFa r\\u1EEDa m\\u1EB7t La Roche-Posay Effaclar Purifying Gel","Price":319000,"Stock":0,"IsActive":true}	::ffff:172.18.0.5	2026-12-14 08:00:42.768775+00
c24a55c9-4052-45ef-8d70-7bc0bdd233f2	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CHANGE_ORDER_STATUS	Order	034dd187-994a-4b08-9ebd-6e9adea645cf	\N	{"ToStatus":"Confirmed","Carrier":null,"TrackingCode":null}	::ffff:172.18.0.5	2026-12-14 08:08:25.738284+00
94551389-3054-4817-a6b9-455fca261cad	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CHANGE_ORDER_STATUS	Order	034dd187-994a-4b08-9ebd-6e9adea645cf	\N	{"ToStatus":"Shipping","Carrier":"Shope","TrackingCode":"STT001"}	::ffff:172.18.0.5	2026-12-14 08:09:03.549077+00
c9026d22-dcca-42ae-9e2e-d5906e0fc922	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CHANGE_ORDER_STATUS	Order	034dd187-994a-4b08-9ebd-6e9adea645cf	\N	{"ToStatus":"Delivered","Carrier":null,"TrackingCode":null}	::ffff:172.18.0.5	2026-12-14 08:09:15.559661+00
235ce6d4-1e71-42ea-8246-1804d1150d89	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CHANGE_ORDER_STATUS	Order	034dd187-994a-4b08-9ebd-6e9adea645cf	\N	{"ToStatus":"Completed","Carrier":null,"TrackingCode":null}	::ffff:172.18.0.5	2026-12-14 08:09:32.976245+00
002e24af-36b2-48f6-b961-c9dc48e7879d	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_UPDATE_MEMBERSHIP_CONFIG	MembershipTierConfig	\N	\N	[{"Tier":"Member","MinSpent":0.00,"SpendPerPoint":100,"MaxPointsPercent":10,"FreeShipThreshold":null},{"Tier":"Silver","MinSpent":100.00,"SpendPerPoint":2000,"MaxPointsPercent":15,"FreeShipThreshold":100.00},{"Tier":"Gold","MinSpent":2000.00,"SpendPerPoint":5000,"MaxPointsPercent":20,"FreeShipThreshold":200.00},{"Tier":"Diamond","MinSpent":5000.00,"SpendPerPoint":10000,"MaxPointsPercent":30,"FreeShipThreshold":0.00}]	::ffff:172.18.0.1	2026-12-14 08:46:38.057563+00
0f0cf1f6-d30c-4f45-9d88-de473e5656ca	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_PROMOTION	Voucher	317b37d9-7d21-47dc-b8be-cce59b7a03af	\N	{"Code":"TESTDEL9","DiscountType":"Fixed","DiscountValue":10000}	::ffff:172.18.0.1	2026-12-14 08:46:38.263506+00
fb8ad78f-db21-4691-b04e-4a203cc77604	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_ACTIVATE_PROMOTION	Voucher	317b37d9-7d21-47dc-b8be-cce59b7a03af	{"Status":"Draft"}	{"Status":"Active"}	::ffff:172.18.0.1	2026-12-14 08:46:38.323701+00
4b851959-ba12-4970-a835-0e2a8cb7aea5	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_PROMOTION	Voucher	317b37d9-7d21-47dc-b8be-cce59b7a03af	\N	\N	::ffff:172.18.0.1	2026-12-14 08:46:38.400091+00
357870eb-f6e1-455e-8377-b8cb98cf8c7a	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_REPLY_EVALUATION	Evaluation	abcfbada-fe43-4396-acca-d25718b71186	\N	{"Reply":"C\\u1EA3m \\u01A1n b\\u1EA1n \\u0111\\u00E3 ph\\u1EA3n h\\u1ED3i cho DAFL."}	::ffff:172.18.0.1	2026-12-14 08:46:39.004458+00
6358059e-d8a6-45a9-8e27-5f316122717d	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_TOGGLE_EVALUATION_VISIBILITY	Evaluation	abcfbada-fe43-4396-acca-d25718b71186	\N	{"IsHidden":true}	::ffff:172.18.0.1	2026-12-14 08:46:39.089455+00
aeae54f8-8d53-4591-97cb-dbfa2746feff	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_TOGGLE_EVALUATION_VISIBILITY	Evaluation	abcfbada-fe43-4396-acca-d25718b71186	\N	{"IsHidden":false}	::ffff:172.18.0.1	2026-12-14 08:46:39.169455+00
\.


--
-- Data for Name: CartItems; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."CartItems" ("Id", "CartId", "ProductId", "Quantity", "UnitPrice", "AddedAt") FROM stdin;
\.


--
-- Data for Name: Carts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Carts" ("Id", "UserId", "SessionId", "CreatedAt", "UpdatedAt") FROM stdin;
29e181ee-90d4-4971-a74b-fb446a6d84ba	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	\N	2026-12-10 04:30:01.171644+00	2026-12-14 08:06:49.877607+00
\.


--
-- Data for Name: Categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Categories" ("Id", "Name", "Slug", "Description", "IconUrl", "IsActive", "SortOrder", "CreatedAt") FROM stdin;
26e146e3-9212-4b4f-a731-7d91939977f0	Chăm sóc tóc	cham-soc-toc	Dầu gội, dầu xả, serum và xịt dưỡng tóc phục hồi	/images/products/hair-oil.jpg	t	6	2026-12-10 03:42:10.085895+00
53a95324-ec8c-4a53-9c3a-7c783b639320	Tẩy trang & Làm sạch	tay-trang-lam-sach	Nước tẩy trang, dầu tẩy trang và sữa rửa mặt dịu nhẹ	/images/products/cleanser-pump.jpg	t	10	2026-12-10 03:42:10.085901+00
5c938b3c-8633-47ba-be61-b46de353422d	Trang điểm	trang-diem	Cushion, kem nền, phấn phủ, mascara và bảng mắt	/images/products/cushion-compact.jpg	t	3	2026-12-10 03:42:10.085889+00
5cfdbf4c-ed2e-4e90-9cec-622b035d40f8	Chống nắng	chong-nang	Kem và xịt chống nắng SPF50+ phổ rộng, kiềm dầu	/images/products/sunscreen-tube.jpg	t	9	2026-12-10 03:42:10.085899+00
8a8c0496-89e6-4f5c-9188-bb13bf9943d8	Nước hoa	nuoc-hoa	Nước hoa chính hãng cho nữ và nam, lưu hương lâu	/images/products/perfume-crystal.jpg	t	4	2026-12-10 03:42:10.085891+00
f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Chăm sóc da	cham-soc-da	Serum, kem dưỡng, toner và tinh chất phục hồi da	/images/products/serum-hyalu.jpg	t	2	2026-12-10 03:42:10.085887+00
f5a43b55-66f8-4560-a8cb-e3b2565ef2f3	Chăm sóc cơ thể	cham-soc-co-the	Sữa dưỡng thể, sữa tắm và tẩy tế bào chết toàn thân	/images/products/cleanser-pump.jpg	t	5	2026-12-10 03:42:10.085892+00
fe560613-a781-46e9-b6ae-9d452b815462	Son môi	son-moi	Son kem, son thỏi, son bóng và son dưỡng chính hãng	/images/products/lipstick-velvet.jpg	t	1	2026-12-10 03:42:10.08567+00
c9f9702a-5b08-4021-8123-c53cae0e31cf	Mặt nạ	mat-na	Mặt nạ giấy, mặt nạ đất sét và mặt nạ ngủ cấp ẩm	/images/products/cream-jar.jpg	t	7	2026-12-10 03:42:10.085896+00
171bd7a8-c061-4dfb-ad2b-655a61eeee9a	Dụng cụ làm đẹp	dung-cu-lam-dep	Máy rửa mặt, cọ, mút trang điểm và gương LED	/images/products/eyeshadow-palette.jpg	f	8	2026-12-10 03:42:10.085898+00
\.


--
-- Data for Name: Evaluations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Evaluations" ("Id", "ProductId", "UserId", "UserName", "Rating", "Comment", "CreatedAt", "OrderId", "IsHidden", "AdminReply", "AdminRepliedAt") FROM stdin;
314e9e83-269a-473c-b117-42dded57a86a	137955f7-514f-484e-92e4-e7bba2b33ef4	\N	Trần Hoàng Nam	5	Son 3CE lên màu chuẩn đẹp, chất kem mịn không khô môi, bền màu cả ngày. Đóng gói cẩn thận!	2026-12-07 03:42:10.292588+00	\N	f	\N	\N
f791f5b8-7b61-4786-b06f-32cb6b312421	0feb7831-e1b9-40a1-9277-61f0a56d8b15	\N	Phạm Quang Minh	5	Son bóng Peripera căng mọng như gương, không dính tóc, mùi thơm nhẹ dễ chịu. Sẽ ủng hộ shop dài dài!	2026-12-05 03:42:10.292649+00	\N	f	\N	\N
abcfbada-fe43-4396-acca-d25718b71186	83612b77-109a-4ef6-977e-f03b523a2967	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	4	tốt	2026-12-14 08:13:05.967192+00	\N	f	\N	\N
\.


--
-- Data for Name: MembershipTierConfigs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MembershipTierConfigs" ("Id", "Tier", "MinSpent", "SpendPerPoint", "MaxPointsPercent", "FreeShipThreshold", "SortOrder") FROM stdin;
20ad2d12-99a9-44c3-bef5-ea0815fa06d3	Gold	2000.00	5000	20	200.00	2
79c23845-774e-46ef-97a9-cb9e656f58a3	Member	0.00	100	10	\N	0
83f79c3d-f427-4517-aaae-f983a2c50c6c	Diamond	5000.00	10000	30	0.00	3
984edec4-06e8-4948-b2be-90103ea1c1c0	Silver	100.00	2000	15	100.00	1
\.


--
-- Data for Name: NewsletterSubscriptions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."NewsletterSubscriptions" ("Id", "Email", "CreatedAt") FROM stdin;
\.


--
-- Data for Name: Notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Notifications" ("Id", "UserId", "Title", "Message", "Type", "IsRead", "MetadataJson", "CreatedAt") FROM stdin;
73bc8b85-dc71-4656-8d46-5170201f8cae	11111111-1111-1111-1111-111111111111	Chào mừng bạn đến với DAFL Store!	Tặng bạn mã ưu đãi DAFL10 giảm ngay 10% cho đơn hàng đầu tiên.	Promotion	f	\N	2026-12-10 03:12:09.855775+00
b6b4f9f5-5c94-4a40-9d26-8b8b4cdb2b6f	11111111-1111-1111-1111-111111111111	Thông báo hệ thống	Hệ thống hỗ trợ đặt hàng trực tuyến và giao hàng nhanh toàn quốc.	System	t	\N	2026-12-10 01:42:09.855838+00
bb60ea1c-e398-4979-978c-409008a0eb8c	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Chào mừng thành viên mới!	Xin chào Phạm Thị Thủy Linh, chúc mừng bạn đã gia nhập DAFL Store. Nhập mã DAFL10 để được giảm 10% đơn hàng đầu tiên!	Promotion	f	\N	2026-12-10 04:29:53.838624+00
2fcf685d-7370-4f76-a183-533614587dd6	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Đơn hàng #2612148163 đã thanh toán thành công!	Cảm ơn quý khách Phạm Thị Thủy Linh. Đơn hàng 25,000đ đã được thanh toán qua PayOS.	Payment	f	\N	2026-12-14 08:07:42.315908+00
\.


--
-- Data for Name: OrderItems; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."OrderItems" ("Id", "OrderId", "ProductId", "ProductName", "ProductImageUrl", "UnitPrice", "Quantity") FROM stdin;
2a9b7b21-6434-4208-a1b0-e73485882b82	c5bb42aa-c094-43dc-a789-a9fa8964682e	dee4cc1a-6d80-4905-ace1-5696c911920f	Sữa rửa mặt La Roche-Posay Effaclar Purifying Gel	https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600	319000.00	1
ae511332-41fd-4d54-9890-5ea81fc2d3e5	5543d242-b107-4c81-b6ed-ed3ea32aea25	18616108-b10a-4210-9a7b-b6b7b8eca664	Sữa rửa mặt CeraVe Foaming Cleanser 236ml	https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=85	329000.00	1
2ae235ed-6996-47d6-8cf2-0b8a8995d533	6dba314e-a87b-487c-935b-63ba43ac498b	f2dca308-a1cf-4d9a-bc5b-cdf6d2ad6338	Mặt nạ ngủ Laneige Water Sleeping Mask	/images/products/cream-jar.jpg	459000.00	1
7e168314-a486-458b-8f4e-a20ddc442ae7	e90cc3a5-3cae-4e83-9244-599c377e2b2a	9b7708e1-884c-4107-be84-a11044439d99	Son Dưỡng Yves Saint Laurent YSL Loveshine Candy	http://localhost:5000/uploads/f3ce71acb69940269312ed6b08e12fcb.jpg	170000.00	1
725bee0c-6462-450a-9be5-a16cf8ccc3e4	034dd187-994a-4b08-9ebd-6e9adea645cf	83612b77-109a-4ef6-977e-f03b523a2967	Son Tint Lì Romand Juicy Lasting	http://localhost:5000/uploads/b79df4b17e574ab8a956b3cad6eb2be9.webp	130000.00	1
\.


--
-- Data for Name: OrderStatusHistories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."OrderStatusHistories" ("Id", "OrderId", "Status", "PreviousStatus", "ChangedByUserId", "Note", "Timestamp") FROM stdin;
2f45dbcc-ee39-43f2-ba51-2c324f625330	c5bb42aa-c094-43dc-a789-a9fa8964682e	0	\N	\N	Khởi tạo đơn hàng - Giữ chỗ kho 15 phút - Chờ thanh toán PayOS	2026-12-10 06:54:15.333637+00
83e0c7a9-96ec-4aaa-ae52-4400e0a2d605	c5bb42aa-c094-43dc-a789-a9fa8964682e	3	0	\N	Hết hạn giữ kho 15 phút (PayOS chưa thanh toán) — đã nhả kho, voucher và điểm.	2026-12-10 07:10:12.831495+00
0cdd6e09-4371-4e7a-8f63-47c517c0a63a	5543d242-b107-4c81-b6ed-ed3ea32aea25	0	\N	\N	Đặt hàng COD - Chờ xác nhận	2026-12-10 07:24:29.764237+00
b4790e4e-9b54-4515-b9a7-369cdcd6a04d	6dba314e-a87b-487c-935b-63ba43ac498b	0	\N	\N	Khởi tạo đơn hàng - Giữ chỗ kho 15 phút - Chờ thanh toán PayOS	2026-12-14 07:14:33.89971+00
a5007efe-95ec-4c12-a18e-6e5984a9f5d4	5543d242-b107-4c81-b6ed-ed3ea32aea25	2	0	\N	Khách hàng hủy đơn. Lý do: Đổi ý, không muốn mua nữa	2026-12-14 07:15:27.387937+00
ede54e6c-73fc-4df2-993e-4449642074fe	6dba314e-a87b-487c-935b-63ba43ac498b	3	0	\N	Hết hạn giữ kho 15 phút (PayOS chưa thanh toán) — đã nhả kho, voucher và điểm.	2026-12-14 07:29:52.979336+00
21bf74e2-de1f-4182-8b55-466914f28db5	e90cc3a5-3cae-4e83-9244-599c377e2b2a	0	\N	\N	Khởi tạo đơn hàng - Giữ chỗ kho 15 phút - Chờ thanh toán PayOS	2026-12-14 07:39:53.171562+00
8e29e2ec-d4d3-4881-8517-c92a0c9dd585	e90cc3a5-3cae-4e83-9244-599c377e2b2a	3	0	\N	Hết hạn giữ kho 15 phút (PayOS chưa thanh toán) — đã nhả kho, voucher và điểm.	2026-12-14 07:54:59.263684+00
65a097ad-3014-4ce8-b954-a2fe99e617ce	034dd187-994a-4b08-9ebd-6e9adea645cf	0	\N	\N	Khởi tạo đơn hàng - Giữ chỗ kho 15 phút - Chờ thanh toán PayOS	2026-12-14 08:06:49.877607+00
7e97fee3-2821-4236-83de-3f3a894433c4	034dd187-994a-4b08-9ebd-6e9adea645cf	7	1	22222222-2222-2222-2222-222222222222	Admin chuyển trạng thái: Chờ xác nhận → Đã xác nhận	2026-12-14 08:08:25.389253+00
3cb7e4c5-2edb-4196-80ac-6b89b672c511	034dd187-994a-4b08-9ebd-6e9adea645cf	5	7	22222222-2222-2222-2222-222222222222	Admin chuyển trạng thái: Đã xác nhận → Đang giao	2026-12-14 08:09:03.537201+00
d74493ec-a6f7-45a5-b1c8-a8e4c4a027f6	034dd187-994a-4b08-9ebd-6e9adea645cf	6	5	22222222-2222-2222-2222-222222222222	Admin chuyển trạng thái: Đang giao → Đã giao	2026-12-14 08:09:15.549396+00
b7eaa202-7d5b-4075-a175-9faeee8dabf3	034dd187-994a-4b08-9ebd-6e9adea645cf	8	6	22222222-2222-2222-2222-222222222222	Admin chuyển trạng thái: Đã giao → Hoàn tất	2026-12-14 08:09:32.940822+00
\.


--
-- Data for Name: Orders; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Orders" ("Id", "OrderCode", "OrderDisplayCode", "PaymentMethod", "ShippingFee", "IdempotencyKey", "StockDeducted", "CancelReason", "CancelledAt", "UserId", "CustomerName", "CustomerEmail", "CustomerPhone", "ShippingAddress", "ShipProvinceCode", "ShipProvinceName", "ShipDistrictCode", "ShipDistrictName", "ShipWardCode", "ShipWardName", "ShipDetailAddress", "ShipNote", "AddressBookId", "SubTotal", "DiscountAmount", "VoucherCode", "TotalAmount", "PointsUsed", "PointsDiscount", "PointsEarned", "FreeShipVoucherCode", "TrackingCode", "Carrier", "InternalNote", "DeliveredAt", "CompletedAt", "Status", "CreatedAt", "ExpiresAt", "PayOSCheckoutUrl") FROM stdin;
c5bb42aa-c094-43dc-a789-a9fa8964682e	2612104716	DH20261210-0001	PayOS	0.00	df2781e2-a437-4698-84bd-44b33086d815	f	\N	\N	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Phường Phúc Xá, Quận Ba Đình, Thành phố Hà Nội	1	Thành phố Hà Nội	1	Quận Ba Đình	1	Phường Phúc Xá	123 cvinh	\N	\N	319000.00	317000.00	FORDEV	2000.00	0	0.00	0	\N	\N	\N	\N	\N	\N	3	2026-12-10 06:54:15.333637+00	2026-12-10 07:09:15.333637+00	http://localhost:3000/mock-payos?orderCode=2612104716&amount=2000
034dd187-994a-4b08-9ebd-6e9adea645cf	2612148163	DH20261214-0003	PayOS	25000.00	783daac5-f920-4ddf-8e73-3516238e871a	t	\N	\N	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Xã Vân Hà, Thị xã Việt Yên, Tỉnh Bắc Giang	24	Tỉnh Bắc Giang	222	Thị xã Việt Yên	7804	Xã Vân Hà	123 cvinh	\N	a2efcd5c-ff68-4f29-bea8-66c11f96ae60	130000.00	130000.00	FORDEV	25000.00	0	0.00	0	\N	STT001	Shope	\N	2026-12-14 08:09:15.549396+00	2026-12-14 08:09:32.940822+00	8	2026-12-14 08:06:49.877607+00	2026-12-14 08:21:49.877607+00	https://pay.payos.vn/web/fc780b7a0f6f4e03a21ca0cd2418370f
5543d242-b107-4c81-b6ed-ed3ea32aea25	2612102304	DH20261210-0002	COD	0.00	4d6c503f-8d66-4e48-bb7c-fce8d481c3a3	t	Đổi ý, không muốn mua nữa	2026-12-14 07:15:27.38727+00	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Xã Vân Hà, Thị xã Việt Yên, Tỉnh Bắc Giang	24	Tỉnh Bắc Giang	222	Thị xã Việt Yên	7804	Xã Vân Hà	123 cvinh	\N	\N	329000.00	327000.00	FORDEV	2000.00	0	0.00	0	\N	\N	\N	\N	\N	\N	2	2026-12-10 07:24:29.764237+00	2027-12-10 07:24:29.764237+00	\N
6dba314e-a87b-487c-935b-63ba43ac498b	2612145023	DH20261214-0001	PayOS	0.00	f932dbf5-8d65-436b-a139-d7a83f2e1e03	f	\N	\N	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Xã Vân Hà, Thị xã Việt Yên, Tỉnh Bắc Giang	24	Tỉnh Bắc Giang	222	Thị xã Việt Yên	7804	Xã Vân Hà	123 cvinh	\N	a2efcd5c-ff68-4f29-bea8-66c11f96ae60	459000.00	457000.00	FORDEV	2000.00	0	0.00	0	\N	\N	\N	\N	\N	\N	3	2026-12-14 07:14:33.89971+00	2026-12-14 07:29:33.89971+00	http://localhost:3000/mock-payos?orderCode=2612145023&amount=2000
e90cc3a5-3cae-4e83-9244-599c377e2b2a	2612144084	DH20261214-0002	PayOS	25000.00	4e767efd-3c7d-4be3-9dc7-bb3b1978a9a2	f	\N	\N	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Xã Vân Hà, Thị xã Việt Yên, Tỉnh Bắc Giang	24	Tỉnh Bắc Giang	222	Thị xã Việt Yên	7804	Xã Vân Hà	123 cvinh	\N	a2efcd5c-ff68-4f29-bea8-66c11f96ae60	170000.00	170000.00	FORDEV	25000.00	0	0.00	0	\N	\N	\N	\N	\N	\N	3	2026-12-14 07:39:53.171562+00	2026-12-14 07:54:53.171562+00	http://localhost:3000/mock-payos?orderCode=2612144084&amount=25000
\.


--
-- Data for Name: PasswordResetCodes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PasswordResetCodes" ("Id", "UserId", "CodeHash", "ExpiresAt", "FailedAttempts", "IsUsed", "CreatedAt") FROM stdin;
\.


--
-- Data for Name: PaymentTransactions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PaymentTransactions" ("Id", "OrderId", "OrderCode", "Amount", "Status", "PayOSTransactionId", "Checksum", "CreatedAt") FROM stdin;
\.


--
-- Data for Name: PointTransactions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PointTransactions" ("Id", "UserId", "OrderId", "Type", "Points", "RemainingPoints", "ExpiresAt", "Reason", "CreatedAt") FROM stdin;
053fe2a1-62c4-402b-9153-8e8720f37159	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	\N	ADMIN_ADJUST	10	10	2027-12-14 07:11:48.161749+00	Admin cộng điểm: test	2026-12-14 07:11:48.161749+00
a4d8c27b-1b3c-4a06-bc26-eb223cc13bd9	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	\N	ADMIN_ADJUST	200	200	2027-12-14 07:12:49.698016+00	Admin cộng điểm: thêm	2026-12-14 07:12:49.698016+00
\.


--
-- Data for Name: Products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Products" ("Id", "CategoryId", "Name", "Slug", "Description", "Price", "OriginalPrice", "Stock", "ReservedStock", "ImageUrl", "ImagesJson", "Rating", "ReviewCount", "IsActive", "IsDeleted", "CreatedAt") FROM stdin;
01a750ba-60ef-4b88-b927-9433bc146b35	5c938b3c-8633-47ba-be61-b46de353422d	Bảng mắt 3CE Multi Eye Color Palette	bang-mat-3ce-multi-eye-color-palette	Bảng 9 màu mắt từ lì đến nhũ, hạt phấn mịn bám tốt, phối màu dễ dàng cho cả trang điểm hàng ngày và dự tiệc.	459000.00	580000.00	55	0	/images/products/eyeshadow-palette.jpg	["/images/products/eyeshadow-palette.jpg","https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cushion-compact.jpg"]	4.8	44	t	f	2026-12-10 03:42:10.169597+00
09e94425-0722-41a3-b2ed-b5659d7afdec	5c938b3c-8633-47ba-be61-b46de353422d	Kem nền Maybelline Fit Me Matte + Poreless	kem-nen-maybelline-fit-me-matte-poreless	Kem nền lì kiềm dầu, che phủ lỗ chân lông, 40 tông màu tiệp mọi màu da, lớp nền mỏng nhẹ tự nhiên.	259000.00	330000.00	100	0	https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cushion-compact.jpg","/images/products/eyeshadow-palette.jpg"]	4.8	79	t	f	2026-12-10 03:42:10.169593+00
0feb7831-e1b9-40a1-9277-61f0a56d8b15	fe560613-a781-46e9-b6ae-9d452b815462	Son bóng Peripera Ink Glasting Lip Gloss	son-bong-peripera-ink-glasting-lip-gloss	Son bóng căng mọng hiệu ứng gương, dưỡng ẩm sâu, màu trong trẻo tự nhiên như vừa ngậm nước.	219000.00	280000.00	85	0	/images/products/lip-oil.jpg	["/images/products/lip-oil.jpg","/images/products/lipstick-velvet.jpg"]	4.8	54	t	f	2026-12-10 03:42:10.169561+00
137955f7-514f-484e-92e4-e7bba2b33ef4	fe560613-a781-46e9-b6ae-9d452b815462	Son kem 3CE Velvet Lip Tint #Taupe	son-kem-3ce-velvet-lip-tint-taupe	Chất son kem xốp mịn như nhung, lên màu chuẩn sắc taupe trầm ấm, bền màu cả ngày mà không khô môi.	289000.00	350000.00	95	0	/images/products/lipstick-velvet.jpg	["/images/products/lipstick-velvet.jpg","/images/products/lip-oil.jpg"]	4.9	78	t	f	2026-12-10 03:42:10.169219+00
18616108-b10a-4210-9a7b-b6b7b8eca664	53a95324-ec8c-4a53-9c3a-7c783b639320	Sữa rửa mặt CeraVe Foaming Cleanser 236ml	sua-rua-mat-cerave-foaming-cleanser-236ml	Sữa rửa mặt tạo bọt dịu nhẹ làm sạch dầu thừa và bụi bẩn, giữ ẩm với Ceramide, không làm khô căng da.	329000.00	420000.00	100	0	https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cleanser-pump.jpg"]	4.9	83	t	f	2026-12-10 03:42:10.169689+00
9b7708e1-884c-4107-be84-a11044439d99	fe560613-a781-46e9-b6ae-9d452b815462	Son Dưỡng Yves Saint Laurent YSL Loveshine Candy	son-duong-yves-saint-laurent-ysl-loveshine-candy	Son dưỡng YSL Loveshine Candy Glow 44B Nude Lavalliere mang sắc hồng nude trong trẻo, giúp môi hồng hào tự nhiên và căng bóng nhẹ. Chất son mềm mịn, dưỡng ẩm tốt, giảm khô môi, che rãnh môi hiệu quả. Thiết kế sang trọng, phù hợp dùng hằng ngày hoặc làm quà tặng cao cấp.	170000.00	170000.00	1000	0	http://localhost:5000/uploads/f3ce71acb69940269312ed6b08e12fcb.jpg	["http://localhost:5000/uploads/f3ce71acb69940269312ed6b08e12fcb.jpg"]	5	0	t	f	2026-12-14 07:34:53.339788+00
2946bed2-f622-4719-bcd7-e874603dcf69	f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Serum La Roche-Posay Hyalu B5 30ml	serum-la-roche-posay-hyalu-b5-30ml	Serum cấp ẩm sâu với Hyaluronic Acid đa tầng và Vitamin B5, phục hồi da căng bóng, mịn màng sau 4 tuần.	689000.00	850000.00	60	0	/images/products/serum-hyalu.jpg	["/images/products/serum-hyalu.jpg","/images/products/cream-jar.jpg","https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	88	t	f	2026-12-10 03:42:10.169572+00
31ab0395-9c6c-4c7a-849d-e605f6bb7e53	c9f9702a-5b08-4021-8123-c53cae0e31cf	Mặt nạ The Ordinary AHA 30% + BHA 2% Peeling Solution	mat-na-the-ordinary-aha-30-bha-2-peeling-solution	Dung dịch tẩy tế bào chết hóa học làm sáng da, mờ thâm và mịn kết cấu da, dùng 1-2 lần mỗi tuần.	289000.00	360000.00	80	0	/images/products/serum-hyalu.jpg	["/images/products/serum-hyalu.jpg","/images/products/cream-jar.jpg"]	4.8	54	t	f	2026-12-10 03:42:10.169651+00
4df79c72-5480-4a9b-a7e8-a3bec3b179e4	5cfdbf4c-ed2e-4e90-9cec-622b035d40f8	Kem chống nắng Anessa Perfect UV Sunscreen SPF50+	kem-chong-nang-anessa-perfect-uv-sunscreen-spf50	Kem chống nắng chống nước và mồ hôi với công nghệ Auto Booster, càng gặp nắng càng bảo vệ mạnh, không bết dính.	489000.00	620000.00	85	0	/images/products/sunscreen-tube.jpg	["/images/products/sunscreen-tube.jpg","https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	87	t	f	2026-12-10 03:42:10.169659+00
b64fbbce-543d-4db6-942c-9d5f98e10b72	fe560613-a781-46e9-b6ae-9d452b815462	Son Dưỡng Dior Collagen Addict Lip Maximizer	son-duong-dior-collagen-addict-lip-maximizer	Son dưỡng Dior Collagen Addict Lip Maximizer giúp dưỡng ẩm, làm mềm và tạo hiệu ứng căng mọng tự nhiên cho đôi môi.	200000.00	200000.00	1000	0	http://localhost:5000/uploads/ea4744f387bf43ee835d3ded5e37c7df.webp	["http://localhost:5000/uploads/ea4744f387bf43ee835d3ded5e37c7df.webp"]	0	0	t	f	2026-12-14 07:33:49.016392+00
83612b77-109a-4ef6-977e-f03b523a2967	fe560613-a781-46e9-b6ae-9d452b815462	Son Tint Lì Romand Juicy Lasting	son-tint-li-romand-juicy-lasting	Son Tint Lì Romand Juicy Lasting chất son bóng nhẹ mịn môi, lên màu chuẩn và giữ ẩm tự nhiên suốt nhiều giờ.	130000.00	130000.00	999	0	http://localhost:5000/uploads/b79df4b17e574ab8a956b3cad6eb2be9.webp	["http://localhost:5000/uploads/b79df4b17e574ab8a956b3cad6eb2be9.webp"]	4	1	t	f	2026-12-14 07:30:52.992552+00
8394338c-1f66-46da-bcab-48ae41908588	8a8c0496-89e6-4f5c-9188-bb13bf9943d8	Nước hoa Chanel Coco Mademoiselle EDP 50ml	nuoc-hoa-chanel-coco-mademoiselle-edp-50ml	Hương hoa cỏ phương Đông sang trọng với cam bergamot, hoa nhài và hoắc hương, lưu hương quyến rũ tới 8 giờ.	899000.00	1150000.00	40	0	/images/products/perfume-crystal.jpg	["/images/products/perfume-crystal.jpg","https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	73	t	f	2026-12-10 03:42:10.169617+00
858ca6ef-990b-474b-95f0-4fba96f82173	26e146e3-9212-4b4f-a731-7d91939977f0	Serum dưỡng tóc L'Oréal Elseve Extraordinary Oil	serum-duong-toc-loreal-elseve-extraordinary-oil	Dầu dưỡng tóc chiết xuất 6 loại hoa quý, thấm nhanh không bết, tóc bóng mượt và thơm dịu suốt ngày.	219000.00	280000.00	90	0	/images/products/hair-oil.jpg	["/images/products/hair-oil.jpg","https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	69	t	f	2026-12-10 03:42:10.169638+00
9be06dac-bb2d-44d7-ac52-c8a93a67bea5	f5a43b55-66f8-4560-a8cb-e3b2565ef2f3	Sữa dưỡng thể CeraVe Daily Moisturizing Lotion	sua-duong-the-cerave-daily-moisturizing-lotion	Lotion dưỡng thể phục hồi hàng rào da với Ceramide, cấp ẩm 24 giờ, không mùi, lành tính cho da nhạy cảm.	359000.00	450000.00	85	0	/images/products/cleanser-pump.jpg	["/images/products/cleanser-pump.jpg","/images/products/cream-jar.jpg"]	4.8	58	t	f	2026-12-10 03:42:10.169631+00
9ccff7a4-3802-4fdc-b263-5f51c1056732	53a95324-ec8c-4a53-9c3a-7c783b639320	Nước tẩy trang Bioderma Sensibio H2O 500ml	nuoc-tay-trang-bioderma-sensibio-h2o-500ml	Nước tẩy trang micellar số 1 cho da nhạy cảm, làm sạch cả lớp trang điểm chống nước mà không cần rửa lại.	449000.00	560000.00	90	0	/images/products/cleanser-pump.jpg	["/images/products/cleanser-pump.jpg","https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	90	t	f	2026-12-10 03:42:10.169687+00
abb734e6-f108-46e3-a131-eddb1f54eb99	171bd7a8-c061-4dfb-ad2b-655a61eeee9a	Bông mút trang điểm Beauty Blender Original	bong-mut-trang-diem-beauty-blender-original	Mút trang điểm không latex, tán kem nền mỏng mịn không vệt, dùng ướt cho lớp nền căng bóng tự nhiên.	349000.00	450000.00	60	0	/images/products/cushion-compact.jpg	["/images/products/cushion-compact.jpg","https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	59	t	f	2026-12-10 03:42:10.169656+00
b53b7326-aa8b-46af-9b40-ccea465e856e	f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Nước cân bằng La Roche-Posay Effaclar Toner 200ml	nuoc-can-bang-la-roche-posay-effaclar-toner-200ml	Toner làm sạch sâu, cân bằng độ pH và kiểm soát dầu thừa, se khít lỗ chân lông cho da dầu mụn.	379000.00	470000.00	90	0	https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/serum-hyalu.jpg","/images/products/cream-jar.jpg"]	4.7	48	f	t	2026-12-10 03:42:10.16959+00
b3aef697-1a49-4ae3-bff6-787ee9e77660	26e146e3-9212-4b4f-a731-7d91939977f0	Dầu gội Cocoon bồ kết và vỏ bưởi	dau-goi-cocoon-bo-ket-va-vo-buoi	Dầu gội thảo dược làm sạch dịu nhẹ, giảm ngứa da đầu, tóc chắc khỏe và bóng mượt tự nhiên.	175000.00	220000.00	100	0	https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/hair-oil.jpg"]	4.9	77	t	f	2026-12-10 03:42:10.169642+00
c3faadb9-ed53-4671-8d53-dd97f0513f49	f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Kem dưỡng Laneige Water Bank Blue Hyaluronic Cream	kem-duong-laneige-water-bank-blue-hyaluronic-cream	Kem dưỡng cấp nước chuyên sâu với Blue Hyaluronic Acid, khóa ẩm 100 giờ, da căng mọng như vừa uống nước.	590000.00	720000.00	55	0	/images/products/cream-jar.jpg	["/images/products/cream-jar.jpg","https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/serum-hyalu.jpg"]	4.9	76	t	f	2026-12-10 03:42:10.169575+00
cd2e9a65-0f4f-4863-9891-305e54aa1375	171bd7a8-c061-4dfb-ad2b-655a61eeee9a	Cọ trang điểm Real Techniques Everyday Essentials Set	co-trang-diem-real-techniques-everyday-essentials-set	Bộ 4 cọ nền, má và mắt lông tổng hợp siêu mềm, tán nền mỏng đều, kèm mút trang điểm tiện lợi.	549000.00	690000.00	55	0	https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cushion-compact.jpg"]	4.8	42	t	f	2026-12-10 03:42:10.169654+00
d42f3cc7-392d-4ccb-b763-4e77e229dc3c	5c938b3c-8633-47ba-be61-b46de353422d	Phấn nước Clio Kill Cover Mesh Glow Cushion	phan-nuoc-clio-kill-cover-mesh-glow-cushion	Cushion che phủ hoàn hảo, lớp nền căng bóng chuẩn Hàn, kiềm dầu tốt và bền màu suốt 12 giờ.	549000.00	680000.00	70	0	/images/products/cushion-compact.jpg	["/images/products/cushion-compact.jpg","/images/products/eyeshadow-palette.jpg","https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	71	t	f	2026-12-10 03:42:10.169592+00
f2dca308-a1cf-4d9a-bc5b-cdf6d2ad6338	c9f9702a-5b08-4021-8123-c53cae0e31cf	Mặt nạ ngủ Laneige Water Sleeping Mask	mat-na-ngu-laneige-water-sleeping-mask	Mặt nạ ngủ cấp nước qua đêm, sáng dậy da căng mọng rạng rỡ như vừa được ngủ đủ 8 tiếng.	459000.00	580000.00	60	0	/images/products/cream-jar.jpg	["/images/products/cream-jar.jpg","/images/products/serum-hyalu.jpg"]	4.9	81	t	f	2026-12-10 03:42:10.169647+00
dee4cc1a-6d80-4905-ace1-5696c911920f	53a95324-ec8c-4a53-9c3a-7c783b639320	Sữa rửa mặt La Roche-Posay Effaclar Purifying Gel	sua-rua-mat-la-roche-posay-effaclar-purifying-gel	Gel rửa mặt làm sạch sâu cho da dầu mụn, giảm bóng nhờn và ngăn mụn quay lại, da sạch thoáng cả ngày.	319000.00	400000.00	1000	0	https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600	["https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600"]	4.8	70	t	f	2026-12-10 03:42:10.169692+00
e529ed45-80cc-4984-b439-e4628ea9afed	5cfdbf4c-ed2e-4e90-9cec-622b035d40f8	Kem chống nắng La Roche-Posay Anthelios UVMune 400	kem-chong-nang-la-roche-posay-anthelios-uvmune-400	Kem chống nắng phổ rộng chống tia UVA dài, kết cấu sữa mỏng nhẹ, không vệt trắng, kiềm dầu suốt 8 giờ.	549000.00	690000.00	70	0	https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/sunscreen-tube.jpg"]	4.9	79	t	f	2026-12-10 03:42:10.16968+00
da07ed71-d0fc-4564-abe5-903d70e59f9d	8a8c0496-89e6-4f5c-9188-bb13bf9943d8	Nước hoa Lancôme La Vie Est Belle EDP 30ml	nuoc-hoa-lancome-la-vie-est-belle-edp-30ml	Hương hoa diên vĩ và hoa nhài hòa cùng praline ngọt ngào, mùi hương hạnh phúc và nữ tính khó quên.	799000.00	990000.00	50	0	https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/perfume-crystal.jpg"]	4.8	55	t	f	2026-12-10 03:42:10.16962+00
f4a75bc7-f388-4d87-860d-df94da63bdc2	f5a43b55-66f8-4560-a8cb-e3b2565ef2f3	Tẩy tế bào chết cơ thể Cocoon Đắk Lắk	tay-te-bao-chet-co-the-cocoon-dak-lak	Hũ tẩy tế bào chết từ hạt Đắk Lắk rang xay, làm sạch da chết và dưỡng sáng, da láng mịn ngay sau lần đầu dùng.	165000.00	210000.00	100	0	/images/products/cream-jar.jpg	["/images/products/cream-jar.jpg","/images/products/cleanser-pump.jpg"]	4.9	74	t	f	2026-12-10 03:42:10.169626+00
\.


--
-- Data for Name: PromotionUsages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PromotionUsages" ("Id", "VoucherId", "UserId", "OrderId", "DiscountAmount", "CreatedAt") FROM stdin;
07e40884-a285-4fe2-8d84-850679a4d7a0	712701ca-b96a-4e48-9ec1-4ef898a61035	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	034dd187-994a-4b08-9ebd-6e9adea645cf	130000.00	2026-12-14 08:06:49.877607+00
\.


--
-- Data for Name: RefundRecords; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."RefundRecords" ("Id", "ReturnRequestId", "OrderId", "Amount", "Status", "TransactionCode", "CreatedAt", "RefundedAt") FROM stdin;
\.


--
-- Data for Name: ReturnRequests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ReturnRequests" ("Id", "OrderId", "UserId", "ProductId", "ProductName", "Quantity", "Reason", "Note", "Status", "AdminNote", "CreatedAt", "ResolvedAt") FROM stdin;
\.


--
-- Data for Name: UserAddresses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."UserAddresses" ("Id", "UserId", "RecipientName", "Phone", "ProvinceCode", "ProvinceName", "DistrictCode", "DistrictName", "WardCode", "WardName", "DetailAddress", "Note", "IsDefault", "CreatedAt") FROM stdin;
a2efcd5c-ff68-4f29-bea8-66c11f96ae60	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	0346263207	24	Tỉnh Bắc Giang	222	Thị xã Việt Yên	7804	Xã Vân Hà	123 cvinh	\N	t	2026-12-10 07:24:30.043675+00
\.


--
-- Data for Name: UserExternalIdentities; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."UserExternalIdentities" ("Id", "UserId", "Provider", "ProviderUserId", "Email", "CreatedAt") FROM stdin;
\.


--
-- Data for Name: Users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Users" ("Id", "Email", "PasswordHash", "FullName", "PhoneNumber", "Address", "AvatarUrl", "Role", "CreatedAt", "IsLocked", "TokenVersion", "LastLoginAt", "MembershipTier", "TotalSpent12m", "BirthDate", "BirthDateChangedAt", "DefaultPaymentMethod", "AutoUsePoints", "EmailVerified", "EmailVerifiedAt", "AdminRoleId") FROM stdin;
8c6202fb-2c21-4fb8-9cc3-4b0473be310b	thuylinhpham310@gmail.com	$2a$11$OgwnGHTYIoNzsLSEOY.xD.mf42kE/lmIxNpQDFr7M/6c5LeP0Sb3a	Phạm Thị Thủy Linh	0346263207	\N	\N	Customer	2026-12-10 04:29:53.838338+00	f	0	2026-12-14 07:14:25.298423+00	Diamond	25000.00	\N	\N	\N	f	t	2026-12-10 04:29:53.838339+00	\N
11111111-1111-1111-1111-111111111111	demo@dafl.vn	$2a$11$7I8QU0fLT3MSu7.LiL8kk.a.vwKP3xuYjwbjdjmNY.Z834feTZov2	Nguyễn Văn Demo	0987654321	Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội	\N	Customer	2026-12-10 03:42:09.75432+00	f	0	2026-12-14 08:46:38.759757+00	Member	0.00	\N	\N	\N	f	t	2026-12-10 03:42:09.754354+00	\N
22222222-2222-2222-2222-222222222222	admin@dafl.vn	$2a$11$7Z0BhpaTtwfTER/tjCPcouAlCS5KIkNXdL8iwDR7H/fCqMOpDLRye	Quản Trị Viên DAFL	0912345678	Tòa nhà Keangnam, Mễ Trì, Hà Nội	\N	SuperAdmin	2026-12-10 03:42:09.754387+00	f	0	2026-12-14 08:48:12.112914+00	Member	0.00	\N	\N	\N	f	t	2026-12-10 03:42:09.754387+00	33333333-3333-3333-3333-333333333333
042a5427-7e23-413b-9722-19e6f875e843	phamductung277@gmail.com	$2a$11$cLVqfmF6oKjMdY2jMcPvJ.DeYAvwtgtCgPDH/vwQ0SSXsXRve/4PG	Phạm Thị Thủy Linh	0346263207	\N	\N	AdminStaff	2026-12-14 07:08:37.340664+00	f	2	\N	Member	0.00	\N	\N	\N	f	t	2026-12-14 07:08:37.340615+00	ac8aad7d-883c-4d4f-b04e-21426ff8a60b
\.


--
-- Data for Name: Vouchers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Vouchers" ("Id", "Code", "Description", "DiscountType", "DiscountValue", "MinOrderAmount", "MaxDiscountAmount", "ExpiryDate", "IsActive", "MaxUses", "UsedCount", "StartDate", "MaxUsesPerUser", "MinTier", "ScopeType", "ScopeCategoryId", "ScopeProductIds", "Status", "DisabledReason", "OwnerUserId", "CreatedAt") FROM stdin;
2dbaaba7-448f-4d81-8b73-a70a0dce43f1	VIP50K	Giảm trực tiếp 50.000đ cho đơn hàng từ 500.000đ	Fixed	50000.00	500000.00	50000.00	2027-01-10 03:42:10.013585+00	t	\N	0	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013585+00
60f9d87e-537f-4611-940b-517b19c6b0b8	FREESHIP	Miễn phí vận chuyển 30.000đ cho đơn từ 200.000đ	Fixed	30000.00	200000.00	30000.00	2027-01-10 03:42:10.013583+00	t	\N	0	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013583+00
4389653d-ffb2-4dde-bc5c-c61beeb79d1f	DAFL20	Giảm trực tiếp 20.000đ cho đơn hàng tân thủ	Fixed	20000.00	100000.00	20000.00	2027-01-10 03:42:10.013582+00	f	\N	0	\N	\N	\N	All	\N	\N	Disabled	Tắt bởi quản trị viên.	\N	2026-12-10 03:42:10.013581+00
35277233-0726-4f8d-ae48-8afad533bae9	DAFL10	Giảm 10% cho mọi đơn hàng (tối đa 100.000đ)	Percentage	10.00	100000.00	100000.00	2027-01-10 03:42:10.013572+00	f	\N	0	\N	\N	\N	All	\N	\N	Disabled	Tắt bởi quản trị viên.	\N	2026-12-10 03:42:10.013569+00
712701ca-b96a-4e48-9ec1-4ef898a61035	FORDEV	Voucher Test Nhà Phát Triển - Trợ giá đơn hàng chỉ còn 2.000đ để test PayOS	Fixed	0.00	0.00	\N	2028-12-10 03:42:10.013287+00	t	\N	1	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013162+00
\.


--
-- Name: AdminRoles AdminRoles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AdminRoles"
    ADD CONSTRAINT "AdminRoles_pkey" PRIMARY KEY ("Id");


--
-- Name: AuditLogs PK_AuditLogs; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditLogs"
    ADD CONSTRAINT "PK_AuditLogs" PRIMARY KEY ("Id");


--
-- Name: CartItems PK_CartItems; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CartItems"
    ADD CONSTRAINT "PK_CartItems" PRIMARY KEY ("Id");


--
-- Name: Carts PK_Carts; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Carts"
    ADD CONSTRAINT "PK_Carts" PRIMARY KEY ("Id");


--
-- Name: Categories PK_Categories; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Categories"
    ADD CONSTRAINT "PK_Categories" PRIMARY KEY ("Id");


--
-- Name: Evaluations PK_Evaluations; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Evaluations"
    ADD CONSTRAINT "PK_Evaluations" PRIMARY KEY ("Id");


--
-- Name: MembershipTierConfigs PK_MembershipTierConfigs; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MembershipTierConfigs"
    ADD CONSTRAINT "PK_MembershipTierConfigs" PRIMARY KEY ("Id");


--
-- Name: NewsletterSubscriptions PK_NewsletterSubscriptions; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."NewsletterSubscriptions"
    ADD CONSTRAINT "PK_NewsletterSubscriptions" PRIMARY KEY ("Id");


--
-- Name: Notifications PK_Notifications; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notifications"
    ADD CONSTRAINT "PK_Notifications" PRIMARY KEY ("Id");


--
-- Name: OrderItems PK_OrderItems; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItems"
    ADD CONSTRAINT "PK_OrderItems" PRIMARY KEY ("Id");


--
-- Name: OrderStatusHistories PK_OrderStatusHistories; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderStatusHistories"
    ADD CONSTRAINT "PK_OrderStatusHistories" PRIMARY KEY ("Id");


--
-- Name: Orders PK_Orders; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Orders"
    ADD CONSTRAINT "PK_Orders" PRIMARY KEY ("Id");


--
-- Name: PasswordResetCodes PK_PasswordResetCodes; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PasswordResetCodes"
    ADD CONSTRAINT "PK_PasswordResetCodes" PRIMARY KEY ("Id");


--
-- Name: PaymentTransactions PK_PaymentTransactions; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentTransactions"
    ADD CONSTRAINT "PK_PaymentTransactions" PRIMARY KEY ("Id");


--
-- Name: PointTransactions PK_PointTransactions; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PointTransactions"
    ADD CONSTRAINT "PK_PointTransactions" PRIMARY KEY ("Id");


--
-- Name: Products PK_Products; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Products"
    ADD CONSTRAINT "PK_Products" PRIMARY KEY ("Id");


--
-- Name: PromotionUsages PK_PromotionUsages; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PromotionUsages"
    ADD CONSTRAINT "PK_PromotionUsages" PRIMARY KEY ("Id");


--
-- Name: RefundRecords PK_RefundRecords; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RefundRecords"
    ADD CONSTRAINT "PK_RefundRecords" PRIMARY KEY ("Id");


--
-- Name: ReturnRequests PK_ReturnRequests; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReturnRequests"
    ADD CONSTRAINT "PK_ReturnRequests" PRIMARY KEY ("Id");


--
-- Name: UserAddresses PK_UserAddresses; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."UserAddresses"
    ADD CONSTRAINT "PK_UserAddresses" PRIMARY KEY ("Id");


--
-- Name: UserExternalIdentities PK_UserExternalIdentities; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."UserExternalIdentities"
    ADD CONSTRAINT "PK_UserExternalIdentities" PRIMARY KEY ("Id");


--
-- Name: Users PK_Users; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Users"
    ADD CONSTRAINT "PK_Users" PRIMARY KEY ("Id");


--
-- Name: Vouchers PK_Vouchers; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Vouchers"
    ADD CONSTRAINT "PK_Vouchers" PRIMARY KEY ("Id");


--
-- Name: IX_AuditLogs_Action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AuditLogs_Action" ON public."AuditLogs" USING btree ("Action");


--
-- Name: IX_AuditLogs_ActorId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AuditLogs_ActorId" ON public."AuditLogs" USING btree ("ActorId");


--
-- Name: IX_AuditLogs_CreatedAt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AuditLogs_CreatedAt" ON public."AuditLogs" USING btree ("CreatedAt");


--
-- Name: IX_CartItems_CartId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_CartItems_CartId" ON public."CartItems" USING btree ("CartId");


--
-- Name: IX_CartItems_ProductId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_CartItems_ProductId" ON public."CartItems" USING btree ("ProductId");


--
-- Name: IX_Carts_SessionId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Carts_SessionId" ON public."Carts" USING btree ("SessionId");


--
-- Name: IX_Carts_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Carts_UserId" ON public."Carts" USING btree ("UserId");


--
-- Name: IX_Categories_Slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Categories_Slug" ON public."Categories" USING btree ("Slug");


--
-- Name: IX_Evaluations_ProductId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Evaluations_ProductId" ON public."Evaluations" USING btree ("ProductId");


--
-- Name: IX_Evaluations_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Evaluations_UserId" ON public."Evaluations" USING btree ("UserId");


--
-- Name: IX_MembershipTierConfigs_Tier; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_MembershipTierConfigs_Tier" ON public."MembershipTierConfigs" USING btree ("Tier");


--
-- Name: IX_Notifications_CreatedAt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Notifications_CreatedAt" ON public."Notifications" USING btree ("CreatedAt");


--
-- Name: IX_Notifications_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Notifications_UserId" ON public."Notifications" USING btree ("UserId");


--
-- Name: IX_OrderItems_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_OrderItems_OrderId" ON public."OrderItems" USING btree ("OrderId");


--
-- Name: IX_OrderItems_ProductId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_OrderItems_ProductId" ON public."OrderItems" USING btree ("ProductId");


--
-- Name: IX_OrderStatusHistories_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_OrderStatusHistories_OrderId" ON public."OrderStatusHistories" USING btree ("OrderId");


--
-- Name: IX_Orders_IdempotencyKey; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Orders_IdempotencyKey" ON public."Orders" USING btree ("IdempotencyKey");


--
-- Name: IX_Orders_OrderCode; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Orders_OrderCode" ON public."Orders" USING btree ("OrderCode");


--
-- Name: IX_Orders_OrderDisplayCode; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Orders_OrderDisplayCode" ON public."Orders" USING btree ("OrderDisplayCode");


--
-- Name: IX_Orders_Status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Orders_Status" ON public."Orders" USING btree ("Status");


--
-- Name: IX_Orders_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Orders_UserId" ON public."Orders" USING btree ("UserId");


--
-- Name: IX_PasswordResetCodes_CreatedAt; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PasswordResetCodes_CreatedAt" ON public."PasswordResetCodes" USING btree ("CreatedAt");


--
-- Name: IX_PasswordResetCodes_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PasswordResetCodes_UserId" ON public."PasswordResetCodes" USING btree ("UserId");


--
-- Name: IX_PaymentTransactions_OrderCode; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PaymentTransactions_OrderCode" ON public."PaymentTransactions" USING btree ("OrderCode");


--
-- Name: IX_PaymentTransactions_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PaymentTransactions_OrderId" ON public."PaymentTransactions" USING btree ("OrderId");


--
-- Name: IX_PointTransactions_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PointTransactions_OrderId" ON public."PointTransactions" USING btree ("OrderId");


--
-- Name: IX_PointTransactions_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PointTransactions_UserId" ON public."PointTransactions" USING btree ("UserId");


--
-- Name: IX_Products_CategoryId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Products_CategoryId" ON public."Products" USING btree ("CategoryId");


--
-- Name: IX_Products_Slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Products_Slug" ON public."Products" USING btree ("Slug");


--
-- Name: IX_PromotionUsages_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PromotionUsages_OrderId" ON public."PromotionUsages" USING btree ("OrderId");


--
-- Name: IX_PromotionUsages_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PromotionUsages_UserId" ON public."PromotionUsages" USING btree ("UserId");


--
-- Name: IX_PromotionUsages_VoucherId_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PromotionUsages_VoucherId_UserId" ON public."PromotionUsages" USING btree ("VoucherId", "UserId");


--
-- Name: IX_RefundRecords_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_RefundRecords_OrderId" ON public."RefundRecords" USING btree ("OrderId");


--
-- Name: IX_RefundRecords_ReturnRequestId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_RefundRecords_ReturnRequestId" ON public."RefundRecords" USING btree ("ReturnRequestId");


--
-- Name: IX_ReturnRequests_OrderId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_ReturnRequests_OrderId" ON public."ReturnRequests" USING btree ("OrderId");


--
-- Name: IX_ReturnRequests_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_ReturnRequests_UserId" ON public."ReturnRequests" USING btree ("UserId");


--
-- Name: IX_UserAddresses_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_UserAddresses_UserId" ON public."UserAddresses" USING btree ("UserId");


--
-- Name: IX_UserExternalIdentities_Provider_ProviderUserId; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_UserExternalIdentities_Provider_ProviderUserId" ON public."UserExternalIdentities" USING btree ("Provider", "ProviderUserId");


--
-- Name: IX_UserExternalIdentities_UserId_Provider; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_UserExternalIdentities_UserId_Provider" ON public."UserExternalIdentities" USING btree ("UserId", "Provider");


--
-- Name: IX_Users_Email; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Users_Email" ON public."Users" USING btree ("Email");


--
-- Name: IX_Vouchers_Code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Vouchers_Code" ON public."Vouchers" USING btree ("Code");


--
-- Name: IX_Vouchers_OwnerUserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Vouchers_OwnerUserId" ON public."Vouchers" USING btree ("OwnerUserId");


--
-- Name: IX_Vouchers_Status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Vouchers_Status" ON public."Vouchers" USING btree ("Status");


--
-- Name: CartItems FK_CartItems_Carts_CartId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CartItems"
    ADD CONSTRAINT "FK_CartItems_Carts_CartId" FOREIGN KEY ("CartId") REFERENCES public."Carts"("Id") ON DELETE CASCADE;


--
-- Name: CartItems FK_CartItems_Products_ProductId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CartItems"
    ADD CONSTRAINT "FK_CartItems_Products_ProductId" FOREIGN KEY ("ProductId") REFERENCES public."Products"("Id") ON DELETE CASCADE;


--
-- Name: Carts FK_Carts_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Carts"
    ADD CONSTRAINT "FK_Carts_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE SET NULL;


--
-- Name: Evaluations FK_Evaluations_Products_ProductId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Evaluations"
    ADD CONSTRAINT "FK_Evaluations_Products_ProductId" FOREIGN KEY ("ProductId") REFERENCES public."Products"("Id") ON DELETE CASCADE;


--
-- Name: Evaluations FK_Evaluations_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Evaluations"
    ADD CONSTRAINT "FK_Evaluations_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE SET NULL;


--
-- Name: Notifications FK_Notifications_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Notifications"
    ADD CONSTRAINT "FK_Notifications_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- Name: OrderItems FK_OrderItems_Orders_OrderId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItems"
    ADD CONSTRAINT "FK_OrderItems_Orders_OrderId" FOREIGN KEY ("OrderId") REFERENCES public."Orders"("Id") ON DELETE CASCADE;


--
-- Name: OrderItems FK_OrderItems_Products_ProductId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderItems"
    ADD CONSTRAINT "FK_OrderItems_Products_ProductId" FOREIGN KEY ("ProductId") REFERENCES public."Products"("Id") ON DELETE RESTRICT;


--
-- Name: OrderStatusHistories FK_OrderStatusHistories_Orders_OrderId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OrderStatusHistories"
    ADD CONSTRAINT "FK_OrderStatusHistories_Orders_OrderId" FOREIGN KEY ("OrderId") REFERENCES public."Orders"("Id") ON DELETE CASCADE;


--
-- Name: Orders FK_Orders_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Orders"
    ADD CONSTRAINT "FK_Orders_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE SET NULL;


--
-- Name: PasswordResetCodes FK_PasswordResetCodes_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PasswordResetCodes"
    ADD CONSTRAINT "FK_PasswordResetCodes_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- Name: PaymentTransactions FK_PaymentTransactions_Orders_OrderId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentTransactions"
    ADD CONSTRAINT "FK_PaymentTransactions_Orders_OrderId" FOREIGN KEY ("OrderId") REFERENCES public."Orders"("Id") ON DELETE CASCADE;


--
-- Name: PointTransactions FK_PointTransactions_Orders_OrderId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PointTransactions"
    ADD CONSTRAINT "FK_PointTransactions_Orders_OrderId" FOREIGN KEY ("OrderId") REFERENCES public."Orders"("Id") ON DELETE SET NULL;


--
-- Name: PointTransactions FK_PointTransactions_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PointTransactions"
    ADD CONSTRAINT "FK_PointTransactions_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- Name: Products FK_Products_Categories_CategoryId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Products"
    ADD CONSTRAINT "FK_Products_Categories_CategoryId" FOREIGN KEY ("CategoryId") REFERENCES public."Categories"("Id") ON DELETE RESTRICT;


--
-- Name: PromotionUsages FK_PromotionUsages_Orders_OrderId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PromotionUsages"
    ADD CONSTRAINT "FK_PromotionUsages_Orders_OrderId" FOREIGN KEY ("OrderId") REFERENCES public."Orders"("Id") ON DELETE CASCADE;


--
-- Name: PromotionUsages FK_PromotionUsages_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PromotionUsages"
    ADD CONSTRAINT "FK_PromotionUsages_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- Name: PromotionUsages FK_PromotionUsages_Vouchers_VoucherId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PromotionUsages"
    ADD CONSTRAINT "FK_PromotionUsages_Vouchers_VoucherId" FOREIGN KEY ("VoucherId") REFERENCES public."Vouchers"("Id") ON DELETE CASCADE;


--
-- Name: RefundRecords FK_RefundRecords_ReturnRequests_ReturnRequestId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RefundRecords"
    ADD CONSTRAINT "FK_RefundRecords_ReturnRequests_ReturnRequestId" FOREIGN KEY ("ReturnRequestId") REFERENCES public."ReturnRequests"("Id") ON DELETE CASCADE;


--
-- Name: ReturnRequests FK_ReturnRequests_Orders_OrderId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReturnRequests"
    ADD CONSTRAINT "FK_ReturnRequests_Orders_OrderId" FOREIGN KEY ("OrderId") REFERENCES public."Orders"("Id") ON DELETE CASCADE;


--
-- Name: ReturnRequests FK_ReturnRequests_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReturnRequests"
    ADD CONSTRAINT "FK_ReturnRequests_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- Name: UserAddresses FK_UserAddresses_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."UserAddresses"
    ADD CONSTRAINT "FK_UserAddresses_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- Name: UserExternalIdentities FK_UserExternalIdentities_Users_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."UserExternalIdentities"
    ADD CONSTRAINT "FK_UserExternalIdentities_Users_UserId" FOREIGN KEY ("UserId") REFERENCES public."Users"("Id") ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict SRNQw9BT2JndzZtmQ1M3lRpUjyRpy4zYFTasWFoBUn9qGdrrD8F77DxejlLJyJC

