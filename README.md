# OOF Project - Hướng Dẫn Cài Đặt và Chạy

Dự án OOF bao gồm 2 phần:
- **cap-oof**: Backend CAP (Cloud Application Programming) cung cấp OData services
- **fiori-oof**: Frontend Fiori UI5 application

## Yêu Cầu Hệ Thống

- **Node.js**: >= 20.x
- **npm**: >= 9.x
- **Git**: Phiên bản mới nhất

## Cấu Trúc Dự Án

```
OOF/
├── cap-oof/          # Backend CAP
└── fiori-oof/        # Frontend Fiori
```

---

## 1. Cài Đặt và Chạy Backend CAP

### 1.1. Di chuyển vào thư mục backend

```powershell
cd cap-oof
```

### 1.2. Cài đặt dependencies

```powershell
npm install
```

### 1.3. Chạy CAP server

* Copy nội dung file .env với nội dung dạng như sau:
```
CIS_CREDENDITAL=
CIS_URL_TOKEN=
CIS_URL_USER=
CPI_CLIENT_ID=
CPI_CLIENT_SECRET=
CPI_CREATE_SO_URL=
CPI_BASE_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
GOOGLE_REFRESH_TOKEN=
BPA_TRIGGER_APPROVAL_DEFINITION_ID=
ACCESS_URL_TOKEN=
ACCESS_ID=
ACCESS_SECRET=
ACCESS_URL=
OOF_APP_ID=
```
Các giá trị thì liên hệ với team CAP để lấy chính xác.
* Thêm file `.cdsrc-private.json` với nội dung:
```
{
  "requires": {
    "[hybrid]": {
      "db": {
        "binding": {
          "type": "cf",
          "apiEndpoint": "https://api.cf.us10-001.hana.ondemand.com",
          "org": "64f04010trial",
          "space": "dev",
          "instance": "OOF-backend-db",
          "key": "OOF-backend-db-key"
        },
        "kind": "hana",
        "vcap": {
          "name": "db"
        }
      },
      "CREATE_SO_TO_S4": {
        "credentials": {
          "type": "cf",
          "apiEndpoint": "https://api.cf.us10-001.hana.ondemand.com",
          "org": "64f04010trial",
          "space": "dev",
          "instance": "cap-oof-destination-service",
          "key": "cap-oof-destination-service-key",
          "destination": "sap_create_so"
        },
        "kind": "rest",
        "vcap": {
          "name": "destinations"
        }
      },
      "GET_LIST_DATA": {
        "credentials": {
          "type": "cf",
          "apiEndpoint": "https://api.cf.us10-001.hana.ondemand.com",
          "org": "64f04010trial",
          "space": "dev",
          "instance": "cap-oof-destination-service",
          "key": "cap-oof-destination-service-key",
          "destination": "get_list_data"
        },
        "kind": "rest",
        "vcap": {
          "name": "destinations"
        }
      },
      "BUILD_PROCESS_AUTOMATION": {
        "credentials": {
          "type": "cf",
          "apiEndpoint": "https://api.cf.us10-001.hana.ondemand.com",
          "org": "64f04010trial",
          "space": "dev",
          "instance": "cap-oof-destination-service",
          "key": "cap-oof-destination-service-key",
          "destination": "sap_process_automation_service_workflow_rest"
        },
        "kind": "rest",
        "vcap": {
          "name": "destinations"
        }
      }
    },
    "destinations": {
      "binding": {
        "type": "cf",
        "apiEndpoint": "https://api.cf.us10-001.hana.ondemand.com",
        "org": "64f04010trial",
        "space": "dev",
        "instance": "cap-oof-destination-service",
        "key": "cap-oof-destination-service-key"
      },
      "kind": "destinations",
      "vcap": {
        "name": "destinations"
      }
    }
  }
}
```
Nội dung file cũng là của bên CAP cung cấp.

**Cách 1: Sử dụng npx (Khuyến nghị)**
Sử dụng câu lệnh này thì sẽ tương đương với việc kết nối trực tiếp đến resource của CAP server trên BTP.
```powershell
npx cds watch --profile hybrid
```


Trường hợp báo lỗi sau:

```
Command failed: cf "oauth-token"
The token expired, was revoked, or the token ID is incorrect. Please log back in to re-authenticate
```

Thực hiện script sau để login và chạy lại:
```
cf login
```

**Cách 2: Sử dụng npm script**
```powershell
npm start
```

**Cách 3: Cài đặt global CDS CLI (Tùy chọn)**
```powershell
npm install -g @sap/cds-dk
cds watch
```

### 1.4. Kiểm tra Backend

- Server sẽ chạy tại: `http://localhost:4004`
- Truy cập: `http://localhost:4004` để xem danh sách các OData services
- OData endpoint: `http://localhost:4004/odata/v4`

---

## 2. Cài Đặt và Chạy Frontend Fiori

### 2.1. Mở terminal mới và di chuyển vào thư mục frontend

```powershell
cd fiori-oof
```

### 2.2. Cài đặt dependencies

```powershell
npm install
```

### 2.3. Chạy Fiori application

```powershell
npm start
```

Hoặc chạy với mock server (không cần backend):
```powershell
npm run start-mock
```

### 2.4. Kiểm tra Frontend

- Application sẽ tự động mở trình duyệt tại: `http://localhost:8080`
- Frontend sẽ kết nối với Backend CAP qua proxy configuration

---

## 3. Cấu Hình Kết Nối OData

### 3.1. Proxy Configuration

File [ui5-local.yaml](fiori-oof/ui5-local.yaml) đã được cấu hình để kết nối với Backend:

```yaml
backend:
  - path: /odata/v4
    url: http://localhost:4004/
  - path: /api
    url: http://localhost:4004/
```

### 3.2. Manifest Configuration

File [manifest.json](fiori-oof/webapp/manifest.json) chứa cấu hình data sources và models.

---

## 4. Quy Trình Phát Triển

### 4.1. Khởi động đầy đủ (2 terminals)

**Terminal 1 - Backend:**
```powershell
cd cap-oof
npx cds watch
```

**Terminal 2 - Frontend:**
```powershell
cd fiori-oof
npm start
```

### 4.2. Hot Reload

- **Backend**: `cds watch` tự động reload khi thay đổi file `.cds`, `.js`
- **Frontend**: UI5 tooling tự động reload khi thay đổi file trong `webapp/`

---

## 5. Build và Deploy

### 5.1. Build Backend

```powershell
cd cap-oof
cds build
```

### 5.2. Build Frontend

**Build thường:**
```powershell
cd fiori-oof
npm run build
```

**Build tối ưu hóa:**
```powershell
npm run build:opt
```

**Build cho Cloud Foundry:**
```powershell
npm run build:cf
```

### 5.3. Build MTA (Multi-Target Application)

**Backend:**
```powershell
cd cap-oof
mbt build
```

**Frontend:**
```powershell
cd fiori-oof
npm run build:mta
```

### 5.4. Deploy Frontend
#### 5.4.1. Script
```powershell
cd fiori-oof
npm run deploy
```
#### 5.4.2. Cập nhật nội dung trên SAP Build Work Zone
Truy cập SAP Build Work Zone, chọn Channel Manager. Ở cột Action, chọn icon Update Content.

---

## 6. Troubleshooting

### 6.1. Lỗi "cds is not recognized"

**Giải pháp:**
- Sử dụng `npx cds watch` thay vì `cds watch`
- Hoặc cài đặt global: `npm install -g @sap/cds-dk`

### 6.2. Lỗi "Cannot find module"

**Giải pháp:**
```powershell
# Xóa node_modules và package-lock.json
rm -r node_modules
rm package-lock.json

# Cài đặt lại
npm install
```

### 6.3. Port đã được sử dụng

**Backend (port 4004):**
```powershell
# Tìm process đang sử dụng port
netstat -ano | findstr :4004

# Kill process
taskkill /PID <PID> /F
```

**Frontend (port 8080):**
```powershell
# Tìm process đang sử dụng port
netstat -ano | findstr :8080

# Kill process
taskkill /PID <PID> /F
```

### 6.4. CORS Issues

Nếu gặp lỗi CORS, kiểm tra cấu hình trong [ui5-local.yaml](fiori-oof/ui5-local.yaml):

```yaml
headers:
  "Access-Control-Allow-Origin": "*"
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
```

---

## 7. Linting và Code Quality

### 7.1. Frontend

```powershell
cd fiori-oof

# Check linting errors
npm run lint

# Auto-fix linting errors
npm run lint:fix
```

---

## 8. Các Lệnh Hữu Ích

### Backend CAP

```powershell
# Xem CDS version
npx cds version

# Compile CDS models
npx cds compile srv -s all

# Deploy to database
npx cds deploy --to sqlite

# Run tests
npm test
```

### Frontend Fiori

```powershell
# Serve dist folder
npm run serve-dist

# Clean build artifacts
rimraf dist
```

---

## 9. Tài Liệu Tham Khảo

- [SAP CAP Documentation](https://cap.cloud.sap/docs/)
- [SAP UI5 Documentation](https://ui5.sap.com/)
- [SAP Fiori Tools](https://help.sap.com/docs/SAP_FIORI_tools)
- [OData V4 Specification](https://www.odata.org/documentation/)

---

## 10. Thông Tin Dự Án

- **Backend Version**: 1.0.0
- **Frontend Version**: 1.0.0
- **Node Version**: >= 20
- **UI5 Version**: 1.134.0

---

## Liên Hệ & Hỗ Trợ

Nếu gặp vấn đề, vui lòng tạo issue hoặc liên hệ team phát triển.
