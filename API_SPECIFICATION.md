# 📱 KEHi AI Secretary - Frontend API Integration (v2)

**Base URL**: `http://localhost:3000/api/v2`
**Auth Header**: `Authorization: Bearer <token>`

---

## 🔐 Authentication

### **POST** `/auth/signup`
Creates a new business account.

**Request Body:**
```json
{
  "business_name": "ABC Dental",
  "owner_name": "Dr. John Smith",
  "email": "john@abcdental.com",
  "phone": "+15551234567",
  "password": "SecurePassword123!"
}
```

**Response (201):**
```json
{
  "token": "jwt_token_here",
  "business": {
    "id": "biz_12345",
    "name": "ABC Dental",
    "email": "john@abcdental.com"
  }
}
```

### **POST** `/auth/login`
Authenticates a business owner.

**Request Body:**
```json
{
  "email": "john@abcdental.com",
  "password": "SecurePassword123!"
}
```

**Response (200):**
```json
{
  "token": "jwt_token_here",
  "business": {
    "id": "biz_12345",
    "name": "ABC Dental"
  }
}
```

### **GET** `/auth/me`
Returns current authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "business": {
    "id": "biz_12345",
    "name": "ABC Dental",
    "email": "john@abcdental.com"
  }
}
```

### **POST** `/auth/forgot-password`
Initiates password reset.

**Request Body:** `{ "email": "..." }`

### **POST** `/auth/reset-password`
Completes password reset.

**Request Body:** `{ "token": "...", "new_password": "..." }`

---

## 🏢 Business Profile

### **GET** `/businesses/:id`
Retrieves business profile.

**Response (200):**
```json
{
  "id": "biz_12345",
  "name": "ABC Dental",
  "email": "john@abcdental.com",
  "phone": "+15551234567",
  "website": "https://abcdental.com",
  "logo_url": "https://storage.com/logo.png",
  "address": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zip": "10001"
  },
  "timezone": "America/New_York"
}
```

### **PATCH** `/businesses/:id`
Updates business profile.

**Request Body:**
```json
{
  "name": "ABC Dental & Ortho",
  "email": "new@email.com",
  "phone": "+1...",
  "website": "https://...",
  "logo_url": "https://...",
  "address": { "street": "...", "city": "...", "state": "...", "zip": "..." },
  "timezone": "America/New_York"
}
```

### **POST** `/upload`
Uploads an image file (logo, etc).

**Request:** `FormData` with `file` field
**Response:** `{ "url": "https://storage.com/uploaded.png" }`

---

## 📅 Schedule Configuration

### **GET** `/businesses/:id/schedule`
Retrieves weekly hours and holidays.

**Response (200):**
```json
{
  "weekly_hours": {
    "monday": { "open": "09:00", "close": "17:00", "closed": false, "breaks": [{"start": "12:00", "end": "13:00"}] },
    "tuesday": { "open": "09:00", "close": "17:00", "closed": false, "breaks": [] },
    "sunday": { "open": "00:00", "close": "00:00", "closed": true, "breaks": [] }
  },
  "holidays": [
    { "id": "1", "date": "2026-12-25", "name": "Christmas" }
  ],
  "settings": {
    "buffer_time_minutes": 15
  }
}
```

### **PATCH** `/businesses/:id/schedule`
Updates schedule.

**Request Body:** Same structure as GET response.

---

## 🤖 AI Settings

### **GET** `/businesses/:id/ai-settings`
Retrieves AI configuration.

**Response (200):**
```json
{
  "greetings": {
    "welcome": "Thank you for calling...",
    "after_hours": "We are closed...",
    "holiday": "Happy holidays..."
  },
  "persona": {
    "tone": "professional",
    "pacing": "medium",
    "formality": "balanced"
  },
  "pronunciation": {
    "business_name": "A-B-C Dental",
    "doctor_names": "Dr. Smith: Doctor Smith",
    "custom_terms": "periodontal: perry-oh-don-tal"
  },
  "department_greetings": {
    "front_desk": "Front desk speaking...",
    "billing": "Billing department..."
  }
}
```

### **PATCH** `/businesses/:id/ai-settings`
Updates AI settings.

**Request Body:** Partial updates accepted.

---

## 🛠️ Services

### **GET** `/businesses/:id/services`
Lists all services.

**Response (200):**
```json
[
  {
    "id": "svc_1",
    "name": "General Checkup",
    "description": "Routine exam",
    "duration_minutes": 30,
    "price": 100,
    "active": true
  }
]
```

### **POST** `/businesses/:id/services`
Creates a new service.

**Request Body:**
```json
{
  "name": "Teeth Whitening",
  "description": "Brighten your smile",
  "duration_minutes": 60,
  "price": 150,
  "active": true
}
```

### **PATCH** `/services/:id`
Updates a service.

### **DELETE** `/services/:id`
Deletes a service.

---

## 🌍 Public Booking (No Auth Required)

### **GET** `/public/businesses/:id/availability`
Gets available time slots.

**Query:** `?date=YYYY-MM-DD`

**Response (200):**
```json
{
  "date": "2026-05-20",
  "slots": ["09:00", "09:30", "10:00", "14:00"]
}
```

### **POST** `/public/appointments`
Books an appointment.

**Request Body:**
```json
{
  "business_id": "biz_123",
  "service_id": "svc_1",
  "patient_name": "Jane Doe",
  "patient_phone": "+15559876543",
  "patient_email": "jane@example.com",
  "date": "2026-05-20",
  "time": "09:00",
  "reason": "Tooth pain"
}
```

---

## 📊 Dashboard Data

### **GET** `/calls`
Retrieves call history.

**Query:** `?business_id=...&limit=50&search=...`

**Response (200):**
```json
[
  {
    "id": "call_999",
    "caller_phone": "+15551112222",
    "start_time": "2026-05-20T09:15:00Z",
    "duration_seconds": 145,
    "outcome": "booked",
    "summary": "Patient booked cleaning.",
    "transcript": "AI: Hello... User: I need..."
  }
]
```

### **GET** `/appointments`
Retrieves appointments.

**Query:** `?business_id=...&date_range=...`

**Response (200):**
```json
[
  {
    "id": "apt_123",
    "patient_name": "Jane Doe",
    "patient_phone": "+15559876543",
    "service_name": "General Checkup",
    "scheduled_at": "2026-05-20T14:00:00Z",
    "status": "confirmed",
    "reason": "Tooth pain"
  }
]
```

### **GET** `/businesses/:id/analytics`
Gets dashboard analytics.

**Query:** `?time_range=30d`

**Response (200):**
```json
{
  "summary": {
    "total_calls": 1240,
    "appointments_booked": 342,
    "conversion_rate": 27.5
  },
  "charts": {
    "calls_by_day": [{ "date": "2026-05-01", "calls": 45 }],
    "outcomes": [{ "name": "Booked", "value": 342 }],
    "peak_hours": [{ "hour": "09:00", "calls": 150 }]
  }
}
```

### **POST** `/appointments/:id/reschedule`
Reschedules an appointment.

**Request Body:** `{ "new_date": "2026-05-21", "new_time": "10:00" }`

### **POST** `/appointments/:id/cancel`
Cancels an appointment.

**Request Body:** `{ "reason": "Patient requested" }`

---

## ✅ Integration Status

| Page | API Integration | Status |
|------|-----------------|--------|
| Login | `authService.login` | ✅ Complete |
| Signup | `authService.signup` | ✅ Complete |
| Onboarding | Session check | ✅ Complete |
| Business Profile | `businessService.getProfile/updateProfile` | ✅ Complete |
| Services | `servicesService.*` | ✅ Complete |
| Schedule | `scheduleService.get/update` | ✅ Complete |
| AI Config | `aiConfigService.get/update` | ✅ Complete |
| Call Logs | `dashboardService.getCalls` | ✅ Complete |
| Appointments | `dashboardService.getAppointments/cancelAppointment` | ✅ Complete |
| Analytics | `dashboardService.getAnalytics` | ✅ Complete |

All API services are defined in `src/lib/api.ts` and fully integrated into all dashboard pages.
