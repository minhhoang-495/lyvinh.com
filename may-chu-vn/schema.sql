-- Bảng lưu lời nhắn từ trang Đặt hàng. Chạy một lần trong phpMyAdmin của hosting.
-- Bộ mã utf8mb4 để giữ đúng dấu tiếng Việt.

CREATE TABLE IF NOT EXISTS loi_nhan (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  created_at       DATETIME     NOT NULL,              -- giờ UTC
  name             VARCHAR(120) NOT NULL,
  phone            VARCHAR(40)  NOT NULL,
  email            VARCHAR(160) NULL,
  topic            VARCHAR(80)  NOT NULL,
  message          TEXT         NOT NULL,
  -- bằng chứng đồng ý (Nghị định 356/2025): thời điểm và đúng câu chữ khách đã đồng ý
  consent_version  VARCHAR(40)  NOT NULL,
  consent_text     VARCHAR(600) NOT NULL,
  consent_at       DATETIME     NOT NULL,
  source_page      VARCHAR(200) NULL,
  ip_hash          CHAR(64)     NOT NULL,              -- mã băm, không lưu địa chỉ IP thật
  status           VARCHAR(20)  NOT NULL DEFAULT 'moi', -- moi | da_lien_he
  contacted_at     DATETIME     NULL,
  INDEX idx_created (created_at),
  INDEX idx_ip (ip_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nhật ký thao tác (không chứa dữ liệu cá nhân), để chứng minh đã xử lý yêu cầu xoá.
CREATE TABLE IF NOT EXISTS nhat_ky (
  id       INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  at       DATETIME     NOT NULL,
  action   VARCHAR(40)  NOT NULL,   -- tao | da_lien_he | xoa_theo_yeu_cau | xoa_het_han | xuat_csv
  ref_id   INT UNSIGNED NULL,
  note     VARCHAR(200) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
