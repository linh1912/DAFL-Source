--
-- PostgreSQL database dump
--

\restrict A9dvPAOXP423NeVxokbwdrOSX82jbMB6NRQ3S4nYQPVjIL8mCvnJShAo5q5bJtc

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
    "CreatedAt" timestamp with time zone NOT NULL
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
\.


--
-- Data for Name: AuditLogs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."AuditLogs" ("Id", "ActorId", "ActorEmail", "Action", "EntityType", "EntityId", "OldValueJson", "NewValueJson", "IpAddress", "CreatedAt") FROM stdin;
3e8d4149-2a97-4180-80b1-e81dbd31f521	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_CREATE_ROLE	AdminRole	d4381a29-5a1b-4415-ab47-64b2880ec2da	\N	{"Code":"ROLE_VERIFY_TMP","Name":"Verify Temp","IsActive":true}	::ffff:172.18.0.1	2026-12-14 03:22:13.847391+00
5d1e3461-17c5-4e6b-bd43-3481dc592960	22222222-2222-2222-2222-222222222222	admin@dafl.vn	ADMIN_DELETE_ROLE	AdminRole	d4381a29-5a1b-4415-ab47-64b2880ec2da	\N	\N	::ffff:172.18.0.1	2026-12-14 03:22:13.963613+00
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
29e181ee-90d4-4971-a74b-fb446a6d84ba	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	\N	2026-12-10 04:30:01.171644+00	2026-12-10 07:24:29.764237+00
\.


--
-- Data for Name: Categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Categories" ("Id", "Name", "Slug", "Description", "IconUrl", "IsActive", "SortOrder", "CreatedAt") FROM stdin;
171bd7a8-c061-4dfb-ad2b-655a61eeee9a	Dụng cụ làm đẹp	dung-cu-lam-dep	Máy rửa mặt, cọ, mút trang điểm và gương LED	/images/products/eyeshadow-palette.jpg	t	8	2026-12-10 03:42:10.085898+00
26e146e3-9212-4b4f-a731-7d91939977f0	Chăm sóc tóc	cham-soc-toc	Dầu gội, dầu xả, serum và xịt dưỡng tóc phục hồi	/images/products/hair-oil.jpg	t	6	2026-12-10 03:42:10.085895+00
53a95324-ec8c-4a53-9c3a-7c783b639320	Tẩy trang & Làm sạch	tay-trang-lam-sach	Nước tẩy trang, dầu tẩy trang và sữa rửa mặt dịu nhẹ	/images/products/cleanser-pump.jpg	t	10	2026-12-10 03:42:10.085901+00
5c938b3c-8633-47ba-be61-b46de353422d	Trang điểm	trang-diem	Cushion, kem nền, phấn phủ, mascara và bảng mắt	/images/products/cushion-compact.jpg	t	3	2026-12-10 03:42:10.085889+00
5cfdbf4c-ed2e-4e90-9cec-622b035d40f8	Chống nắng	chong-nang	Kem và xịt chống nắng SPF50+ phổ rộng, kiềm dầu	/images/products/sunscreen-tube.jpg	t	9	2026-12-10 03:42:10.085899+00
8a8c0496-89e6-4f5c-9188-bb13bf9943d8	Nước hoa	nuoc-hoa	Nước hoa chính hãng cho nữ và nam, lưu hương lâu	/images/products/perfume-crystal.jpg	t	4	2026-12-10 03:42:10.085891+00
c9f9702a-5b08-4021-8123-c53cae0e31cf	Mặt nạ	mat-na	Mặt nạ giấy, mặt nạ đất sét và mặt nạ ngủ cấp ẩm	/images/products/cream-jar.jpg	t	7	2026-12-10 03:42:10.085896+00
f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Chăm sóc da	cham-soc-da	Serum, kem dưỡng, toner và tinh chất phục hồi da	/images/products/serum-hyalu.jpg	t	2	2026-12-10 03:42:10.085887+00
f5a43b55-66f8-4560-a8cb-e3b2565ef2f3	Chăm sóc cơ thể	cham-soc-co-the	Sữa dưỡng thể, sữa tắm và tẩy tế bào chết toàn thân	/images/products/cleanser-pump.jpg	t	5	2026-12-10 03:42:10.085892+00
fe560613-a781-46e9-b6ae-9d452b815462	Son môi	son-moi	Son kem, son thỏi, son bóng và son dưỡng chính hãng	/images/products/lipstick-velvet.jpg	t	1	2026-12-10 03:42:10.08567+00
\.


--
-- Data for Name: Evaluations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Evaluations" ("Id", "ProductId", "UserId", "UserName", "Rating", "Comment", "CreatedAt") FROM stdin;
314e9e83-269a-473c-b117-42dded57a86a	137955f7-514f-484e-92e4-e7bba2b33ef4	\N	Trần Hoàng Nam	5	Son 3CE lên màu chuẩn đẹp, chất kem mịn không khô môi, bền màu cả ngày. Đóng gói cẩn thận!	2026-12-07 03:42:10.292588+00
f791f5b8-7b61-4786-b06f-32cb6b312421	0feb7831-e1b9-40a1-9277-61f0a56d8b15	\N	Phạm Quang Minh	5	Son bóng Peripera căng mọng như gương, không dính tóc, mùi thơm nhẹ dễ chịu. Sẽ ủng hộ shop dài dài!	2026-12-05 03:42:10.292649+00
\.


--
-- Data for Name: MembershipTierConfigs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MembershipTierConfigs" ("Id", "Tier", "MinSpent", "SpendPerPoint", "MaxPointsPercent", "FreeShipThreshold", "SortOrder") FROM stdin;
20ad2d12-99a9-44c3-bef5-ea0815fa06d3	Gold	5000000.00	10000	20	99000.00	2
79c23845-774e-46ef-97a9-cb9e656f58a3	Member	0.00	20000	10	\N	0
83f79c3d-f427-4517-aaae-f983a2c50c6c	Diamond	15000000.00	8000	30	0.00	3
984edec4-06e8-4948-b2be-90103ea1c1c0	Silver	2000000.00	15000	15	199000.00	1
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
\.


--
-- Data for Name: OrderItems; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."OrderItems" ("Id", "OrderId", "ProductId", "ProductName", "ProductImageUrl", "UnitPrice", "Quantity") FROM stdin;
2a9b7b21-6434-4208-a1b0-e73485882b82	c5bb42aa-c094-43dc-a789-a9fa8964682e	dee4cc1a-6d80-4905-ace1-5696c911920f	Sữa rửa mặt La Roche-Posay Effaclar Purifying Gel	https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600	319000.00	1
ae511332-41fd-4d54-9890-5ea81fc2d3e5	5543d242-b107-4c81-b6ed-ed3ea32aea25	18616108-b10a-4210-9a7b-b6b7b8eca664	Sữa rửa mặt CeraVe Foaming Cleanser 236ml	https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=85	329000.00	1
\.


--
-- Data for Name: OrderStatusHistories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."OrderStatusHistories" ("Id", "OrderId", "Status", "PreviousStatus", "ChangedByUserId", "Note", "Timestamp") FROM stdin;
2f45dbcc-ee39-43f2-ba51-2c324f625330	c5bb42aa-c094-43dc-a789-a9fa8964682e	0	\N	\N	Khởi tạo đơn hàng - Giữ chỗ kho 15 phút - Chờ thanh toán PayOS	2026-12-10 06:54:15.333637+00
83e0c7a9-96ec-4aaa-ae52-4400e0a2d605	c5bb42aa-c094-43dc-a789-a9fa8964682e	3	0	\N	Hết hạn giữ kho 15 phút (PayOS chưa thanh toán) — đã nhả kho, voucher và điểm.	2026-12-10 07:10:12.831495+00
0cdd6e09-4371-4e7a-8f63-47c517c0a63a	5543d242-b107-4c81-b6ed-ed3ea32aea25	0	\N	\N	Đặt hàng COD - Chờ xác nhận	2026-12-10 07:24:29.764237+00
\.


--
-- Data for Name: Orders; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Orders" ("Id", "OrderCode", "OrderDisplayCode", "PaymentMethod", "ShippingFee", "IdempotencyKey", "StockDeducted", "CancelReason", "CancelledAt", "UserId", "CustomerName", "CustomerEmail", "CustomerPhone", "ShippingAddress", "ShipProvinceCode", "ShipProvinceName", "ShipDistrictCode", "ShipDistrictName", "ShipWardCode", "ShipWardName", "ShipDetailAddress", "ShipNote", "AddressBookId", "SubTotal", "DiscountAmount", "VoucherCode", "TotalAmount", "PointsUsed", "PointsDiscount", "PointsEarned", "FreeShipVoucherCode", "TrackingCode", "Carrier", "InternalNote", "DeliveredAt", "CompletedAt", "Status", "CreatedAt", "ExpiresAt", "PayOSCheckoutUrl") FROM stdin;
c5bb42aa-c094-43dc-a789-a9fa8964682e	2612104716	DH20261210-0001	PayOS	0.00	df2781e2-a437-4698-84bd-44b33086d815	f	\N	\N	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Phường Phúc Xá, Quận Ba Đình, Thành phố Hà Nội	1	Thành phố Hà Nội	1	Quận Ba Đình	1	Phường Phúc Xá	123 cvinh	\N	\N	319000.00	317000.00	FORDEV	2000.00	0	0.00	0	\N	\N	\N	\N	\N	\N	3	2026-12-10 06:54:15.333637+00	2026-12-10 07:09:15.333637+00	http://localhost:3000/mock-payos?orderCode=2612104716&amount=2000
5543d242-b107-4c81-b6ed-ed3ea32aea25	2612102304	DH20261210-0002	COD	0.00	4d6c503f-8d66-4e48-bb7c-fce8d481c3a3	t	\N	\N	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	Phạm Thị Thủy Linh	thuylinhpham310@gmail.com	0346263207	123 cvinh, Xã Vân Hà, Thị xã Việt Yên, Tỉnh Bắc Giang	24	Tỉnh Bắc Giang	222	Thị xã Việt Yên	7804	Xã Vân Hà	123 cvinh	\N	\N	329000.00	327000.00	FORDEV	2000.00	0	0.00	0	\N	\N	\N	\N	\N	\N	0	2026-12-10 07:24:29.764237+00	2027-12-10 07:24:29.764237+00	\N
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
\.


--
-- Data for Name: Products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Products" ("Id", "CategoryId", "Name", "Slug", "Description", "Price", "OriginalPrice", "Stock", "ReservedStock", "ImageUrl", "ImagesJson", "Rating", "ReviewCount", "IsActive", "IsDeleted", "CreatedAt") FROM stdin;
01a750ba-60ef-4b88-b927-9433bc146b35	5c938b3c-8633-47ba-be61-b46de353422d	Bảng mắt 3CE Multi Eye Color Palette	bang-mat-3ce-multi-eye-color-palette	Bảng 9 màu mắt từ lì đến nhũ, hạt phấn mịn bám tốt, phối màu dễ dàng cho cả trang điểm hàng ngày và dự tiệc.	459000.00	580000.00	55	0	/images/products/eyeshadow-palette.jpg	["/images/products/eyeshadow-palette.jpg","https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cushion-compact.jpg"]	4.8	44	t	f	2026-12-10 03:42:10.169597+00
09e94425-0722-41a3-b2ed-b5659d7afdec	5c938b3c-8633-47ba-be61-b46de353422d	Kem nền Maybelline Fit Me Matte + Poreless	kem-nen-maybelline-fit-me-matte-poreless	Kem nền lì kiềm dầu, che phủ lỗ chân lông, 40 tông màu tiệp mọi màu da, lớp nền mỏng nhẹ tự nhiên.	259000.00	330000.00	100	0	https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cushion-compact.jpg","/images/products/eyeshadow-palette.jpg"]	4.8	79	t	f	2026-12-10 03:42:10.169593+00
0feb7831-e1b9-40a1-9277-61f0a56d8b15	fe560613-a781-46e9-b6ae-9d452b815462	Son bóng Peripera Ink Glasting Lip Gloss	son-bong-peripera-ink-glasting-lip-gloss	Son bóng căng mọng hiệu ứng gương, dưỡng ẩm sâu, màu trong trẻo tự nhiên như vừa ngậm nước.	219000.00	280000.00	85	0	/images/products/lip-oil.jpg	["/images/products/lip-oil.jpg","/images/products/lipstick-velvet.jpg"]	4.8	54	t	f	2026-12-10 03:42:10.169561+00
137955f7-514f-484e-92e4-e7bba2b33ef4	fe560613-a781-46e9-b6ae-9d452b815462	Son kem 3CE Velvet Lip Tint #Taupe	son-kem-3ce-velvet-lip-tint-taupe	Chất son kem xốp mịn như nhung, lên màu chuẩn sắc taupe trầm ấm, bền màu cả ngày mà không khô môi.	289000.00	350000.00	95	0	/images/products/lipstick-velvet.jpg	["/images/products/lipstick-velvet.jpg","/images/products/lip-oil.jpg"]	4.9	78	t	f	2026-12-10 03:42:10.169219+00
18616108-b10a-4210-9a7b-b6b7b8eca664	53a95324-ec8c-4a53-9c3a-7c783b639320	Sữa rửa mặt CeraVe Foaming Cleanser 236ml	sua-rua-mat-cerave-foaming-cleanser-236ml	Sữa rửa mặt tạo bọt dịu nhẹ làm sạch dầu thừa và bụi bẩn, giữ ẩm với Ceramide, không làm khô căng da.	329000.00	420000.00	99	0	https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cleanser-pump.jpg"]	4.9	83	t	f	2026-12-10 03:42:10.169689+00
2946bed2-f622-4719-bcd7-e874603dcf69	f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Serum La Roche-Posay Hyalu B5 30ml	serum-la-roche-posay-hyalu-b5-30ml	Serum cấp ẩm sâu với Hyaluronic Acid đa tầng và Vitamin B5, phục hồi da căng bóng, mịn màng sau 4 tuần.	689000.00	850000.00	60	0	/images/products/serum-hyalu.jpg	["/images/products/serum-hyalu.jpg","/images/products/cream-jar.jpg","https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	88	t	f	2026-12-10 03:42:10.169572+00
31ab0395-9c6c-4c7a-849d-e605f6bb7e53	c9f9702a-5b08-4021-8123-c53cae0e31cf	Mặt nạ The Ordinary AHA 30% + BHA 2% Peeling Solution	mat-na-the-ordinary-aha-30-bha-2-peeling-solution	Dung dịch tẩy tế bào chết hóa học làm sáng da, mờ thâm và mịn kết cấu da, dùng 1-2 lần mỗi tuần.	289000.00	360000.00	80	0	/images/products/serum-hyalu.jpg	["/images/products/serum-hyalu.jpg","/images/products/cream-jar.jpg"]	4.8	54	t	f	2026-12-10 03:42:10.169651+00
4df79c72-5480-4a9b-a7e8-a3bec3b179e4	5cfdbf4c-ed2e-4e90-9cec-622b035d40f8	Kem chống nắng Anessa Perfect UV Sunscreen SPF50+	kem-chong-nang-anessa-perfect-uv-sunscreen-spf50	Kem chống nắng chống nước và mồ hôi với công nghệ Auto Booster, càng gặp nắng càng bảo vệ mạnh, không bết dính.	489000.00	620000.00	85	0	/images/products/sunscreen-tube.jpg	["/images/products/sunscreen-tube.jpg","https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	87	t	f	2026-12-10 03:42:10.169659+00
8394338c-1f66-46da-bcab-48ae41908588	8a8c0496-89e6-4f5c-9188-bb13bf9943d8	Nước hoa Chanel Coco Mademoiselle EDP 50ml	nuoc-hoa-chanel-coco-mademoiselle-edp-50ml	Hương hoa cỏ phương Đông sang trọng với cam bergamot, hoa nhài và hoắc hương, lưu hương quyến rũ tới 8 giờ.	899000.00	1150000.00	40	0	/images/products/perfume-crystal.jpg	["/images/products/perfume-crystal.jpg","https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	73	t	f	2026-12-10 03:42:10.169617+00
858ca6ef-990b-474b-95f0-4fba96f82173	26e146e3-9212-4b4f-a731-7d91939977f0	Serum dưỡng tóc L'Oréal Elseve Extraordinary Oil	serum-duong-toc-loreal-elseve-extraordinary-oil	Dầu dưỡng tóc chiết xuất 6 loại hoa quý, thấm nhanh không bết, tóc bóng mượt và thơm dịu suốt ngày.	219000.00	280000.00	90	0	/images/products/hair-oil.jpg	["/images/products/hair-oil.jpg","https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	69	t	f	2026-12-10 03:42:10.169638+00
9be06dac-bb2d-44d7-ac52-c8a93a67bea5	f5a43b55-66f8-4560-a8cb-e3b2565ef2f3	Sữa dưỡng thể CeraVe Daily Moisturizing Lotion	sua-duong-the-cerave-daily-moisturizing-lotion	Lotion dưỡng thể phục hồi hàng rào da với Ceramide, cấp ẩm 24 giờ, không mùi, lành tính cho da nhạy cảm.	359000.00	450000.00	85	0	/images/products/cleanser-pump.jpg	["/images/products/cleanser-pump.jpg","/images/products/cream-jar.jpg"]	4.8	58	t	f	2026-12-10 03:42:10.169631+00
9ccff7a4-3802-4fdc-b263-5f51c1056732	53a95324-ec8c-4a53-9c3a-7c783b639320	Nước tẩy trang Bioderma Sensibio H2O 500ml	nuoc-tay-trang-bioderma-sensibio-h2o-500ml	Nước tẩy trang micellar số 1 cho da nhạy cảm, làm sạch cả lớp trang điểm chống nước mà không cần rửa lại.	449000.00	560000.00	90	0	/images/products/cleanser-pump.jpg	["/images/products/cleanser-pump.jpg","https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	90	t	f	2026-12-10 03:42:10.169687+00
abb734e6-f108-46e3-a131-eddb1f54eb99	171bd7a8-c061-4dfb-ad2b-655a61eeee9a	Bông mút trang điểm Beauty Blender Original	bong-mut-trang-diem-beauty-blender-original	Mút trang điểm không latex, tán kem nền mỏng mịn không vệt, dùng ướt cho lớp nền căng bóng tự nhiên.	349000.00	450000.00	60	0	/images/products/cushion-compact.jpg	["/images/products/cushion-compact.jpg","https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	59	t	f	2026-12-10 03:42:10.169656+00
b3aef697-1a49-4ae3-bff6-787ee9e77660	26e146e3-9212-4b4f-a731-7d91939977f0	Dầu gội Cocoon bồ kết và vỏ bưởi	dau-goi-cocoon-bo-ket-va-vo-buoi	Dầu gội thảo dược làm sạch dịu nhẹ, giảm ngứa da đầu, tóc chắc khỏe và bóng mượt tự nhiên.	175000.00	220000.00	100	0	https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/hair-oil.jpg"]	4.9	77	t	f	2026-12-10 03:42:10.169642+00
b53b7326-aa8b-46af-9b40-ccea465e856e	f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Nước cân bằng La Roche-Posay Effaclar Toner 200ml	nuoc-can-bang-la-roche-posay-effaclar-toner-200ml	Toner làm sạch sâu, cân bằng độ pH và kiểm soát dầu thừa, se khít lỗ chân lông cho da dầu mụn.	379000.00	470000.00	90	0	https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/serum-hyalu.jpg","/images/products/cream-jar.jpg"]	4.7	48	t	f	2026-12-10 03:42:10.16959+00
c3faadb9-ed53-4671-8d53-dd97f0513f49	f18651a7-ae7c-4d21-8b98-dc43a510d0b2	Kem dưỡng Laneige Water Bank Blue Hyaluronic Cream	kem-duong-laneige-water-bank-blue-hyaluronic-cream	Kem dưỡng cấp nước chuyên sâu với Blue Hyaluronic Acid, khóa ẩm 100 giờ, da căng mọng như vừa uống nước.	590000.00	720000.00	55	0	/images/products/cream-jar.jpg	["/images/products/cream-jar.jpg","https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/serum-hyalu.jpg"]	4.9	76	t	f	2026-12-10 03:42:10.169575+00
cd2e9a65-0f4f-4863-9891-305e54aa1375	171bd7a8-c061-4dfb-ad2b-655a61eeee9a	Cọ trang điểm Real Techniques Everyday Essentials Set	co-trang-diem-real-techniques-everyday-essentials-set	Bộ 4 cọ nền, má và mắt lông tổng hợp siêu mềm, tán nền mỏng đều, kèm mút trang điểm tiện lợi.	549000.00	690000.00	55	0	https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/cushion-compact.jpg"]	4.8	42	t	f	2026-12-10 03:42:10.169654+00
d42f3cc7-392d-4ccb-b763-4e77e229dc3c	5c938b3c-8633-47ba-be61-b46de353422d	Phấn nước Clio Kill Cover Mesh Glow Cushion	phan-nuoc-clio-kill-cover-mesh-glow-cushion	Cushion che phủ hoàn hảo, lớp nền căng bóng chuẩn Hàn, kiềm dầu tốt và bền màu suốt 12 giờ.	549000.00	680000.00	70	0	/images/products/cushion-compact.jpg	["/images/products/cushion-compact.jpg","/images/products/eyeshadow-palette.jpg","https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85"]	4.9	71	t	f	2026-12-10 03:42:10.169592+00
dee4cc1a-6d80-4905-ace1-5696c911920f	53a95324-ec8c-4a53-9c3a-7c783b639320	Sữa rửa mặt La Roche-Posay Effaclar Purifying Gel	sua-rua-mat-la-roche-posay-effaclar-purifying-gel	Gel rửa mặt làm sạch sâu cho da dầu mụn, giảm bóng nhờn và ngăn mụn quay lại, da sạch thoáng cả ngày.	319000.00	400000.00	0	0	https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600	["https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600","https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600"]	4.8	70	f	f	2026-12-10 03:42:10.169692+00
e529ed45-80cc-4984-b439-e4628ea9afed	5cfdbf4c-ed2e-4e90-9cec-622b035d40f8	Kem chống nắng La Roche-Posay Anthelios UVMune 400	kem-chong-nang-la-roche-posay-anthelios-uvmune-400	Kem chống nắng phổ rộng chống tia UVA dài, kết cấu sữa mỏng nhẹ, không vệt trắng, kiềm dầu suốt 8 giờ.	549000.00	690000.00	70	0	https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/sunscreen-tube.jpg"]	4.9	79	t	f	2026-12-10 03:42:10.16968+00
da07ed71-d0fc-4564-abe5-903d70e59f9d	8a8c0496-89e6-4f5c-9188-bb13bf9943d8	Nước hoa Lancôme La Vie Est Belle EDP 30ml	nuoc-hoa-lancome-la-vie-est-belle-edp-30ml	Hương hoa diên vĩ và hoa nhài hòa cùng praline ngọt ngào, mùi hương hạnh phúc và nữ tính khó quên.	799000.00	990000.00	50	0	https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format&fit=crop&w=1000&q=85	["https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format\\u0026fit=crop\\u0026w=1000\\u0026q=85","/images/products/perfume-crystal.jpg"]	4.8	55	t	f	2026-12-10 03:42:10.16962+00
f2dca308-a1cf-4d9a-bc5b-cdf6d2ad6338	c9f9702a-5b08-4021-8123-c53cae0e31cf	Mặt nạ ngủ Laneige Water Sleeping Mask	mat-na-ngu-laneige-water-sleeping-mask	Mặt nạ ngủ cấp nước qua đêm, sáng dậy da căng mọng rạng rỡ như vừa được ngủ đủ 8 tiếng.	459000.00	580000.00	60	0	/images/products/cream-jar.jpg	["/images/products/cream-jar.jpg","/images/products/serum-hyalu.jpg"]	4.9	81	t	f	2026-12-10 03:42:10.169647+00
f4a75bc7-f388-4d87-860d-df94da63bdc2	f5a43b55-66f8-4560-a8cb-e3b2565ef2f3	Tẩy tế bào chết cơ thể Cocoon Đắk Lắk	tay-te-bao-chet-co-the-cocoon-dak-lak	Hũ tẩy tế bào chết từ hạt Đắk Lắk rang xay, làm sạch da chết và dưỡng sáng, da láng mịn ngay sau lần đầu dùng.	165000.00	210000.00	100	0	/images/products/cream-jar.jpg	["/images/products/cream-jar.jpg","/images/products/cleanser-pump.jpg"]	4.9	74	t	f	2026-12-10 03:42:10.169626+00
\.


--
-- Data for Name: PromotionUsages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."PromotionUsages" ("Id", "VoucherId", "UserId", "OrderId", "DiscountAmount", "CreatedAt") FROM stdin;
b92c2ef7-a2b3-448e-86b2-f0c85a029c18	712701ca-b96a-4e48-9ec1-4ef898a61035	8c6202fb-2c21-4fb8-9cc3-4b0473be310b	5543d242-b107-4c81-b6ed-ed3ea32aea25	327000.00	2026-12-10 07:24:29.764237+00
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
11111111-1111-1111-1111-111111111111	demo@dafl.vn	$2a$11$7I8QU0fLT3MSu7.LiL8kk.a.vwKP3xuYjwbjdjmNY.Z834feTZov2	Nguyễn Văn Demo	0987654321	Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội	\N	Customer	2026-12-10 03:42:09.75432+00	f	0	\N	Member	0.00	\N	\N	\N	f	t	2026-12-10 03:42:09.754354+00	\N
8c6202fb-2c21-4fb8-9cc3-4b0473be310b	thuylinhpham310@gmail.com	$2a$11$OgwnGHTYIoNzsLSEOY.xD.mf42kE/lmIxNpQDFr7M/6c5LeP0Sb3a	Phạm Thị Thủy Linh	0346263207	\N	\N	Customer	2026-12-10 04:29:53.838338+00	f	0	2026-12-14 02:15:52.155011+00	Member	0.00	\N	\N	\N	f	t	2026-12-10 04:29:53.838339+00	\N
22222222-2222-2222-2222-222222222222	admin@dafl.vn	$2a$11$7Z0BhpaTtwfTER/tjCPcouAlCS5KIkNXdL8iwDR7H/fCqMOpDLRye	Quản Trị Viên DAFL	0912345678	Tòa nhà Keangnam, Mễ Trì, Hà Nội	\N	SuperAdmin	2026-12-10 03:42:09.754387+00	f	0	2026-12-14 03:22:24.735068+00	Member	0.00	\N	\N	\N	f	t	2026-12-10 03:42:09.754387+00	33333333-3333-3333-3333-333333333333
\.


--
-- Data for Name: Vouchers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Vouchers" ("Id", "Code", "Description", "DiscountType", "DiscountValue", "MinOrderAmount", "MaxDiscountAmount", "ExpiryDate", "IsActive", "MaxUses", "UsedCount", "StartDate", "MaxUsesPerUser", "MinTier", "ScopeType", "ScopeCategoryId", "ScopeProductIds", "Status", "DisabledReason", "OwnerUserId", "CreatedAt") FROM stdin;
2dbaaba7-448f-4d81-8b73-a70a0dce43f1	VIP50K	Giảm trực tiếp 50.000đ cho đơn hàng từ 500.000đ	Fixed	50000.00	500000.00	50000.00	2027-01-10 03:42:10.013585+00	t	\N	0	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013585+00
35277233-0726-4f8d-ae48-8afad533bae9	DAFL10	Giảm 10% cho mọi đơn hàng (tối đa 100.000đ)	Percentage	10.00	100000.00	100000.00	2027-01-10 03:42:10.013572+00	t	\N	0	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013569+00
4389653d-ffb2-4dde-bc5c-c61beeb79d1f	DAFL20	Giảm trực tiếp 20.000đ cho đơn hàng tân thủ	Fixed	20000.00	100000.00	20000.00	2027-01-10 03:42:10.013582+00	t	\N	0	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013581+00
60f9d87e-537f-4611-940b-517b19c6b0b8	FREESHIP	Miễn phí vận chuyển 30.000đ cho đơn từ 200.000đ	Fixed	30000.00	200000.00	30000.00	2027-01-10 03:42:10.013583+00	t	\N	0	\N	\N	\N	All	\N	\N	Active	\N	\N	2026-12-10 03:42:10.013583+00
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

\unrestrict A9dvPAOXP423NeVxokbwdrOSX82jbMB6NRQ3S4nYQPVjIL8mCvnJShAo5q5bJtc

