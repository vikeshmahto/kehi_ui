# KEHi Platform - Technical Architecture

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                             │
├─────────────────────────────────────────────────────────────────┤
│  Web App (Next.js PWA)  │  iOS App (Capacitor)  │  Android App  │
└────────────┬────────────┴──────────────┬────────────────────────┘
             │                           │
             └───────────┬───────────────┘
                         │
┌────────────────────────┴──────────────────────────────────┐
│                    API Gateway / Load Balancer             │
└────────────────────────┬──────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼──────┐  ┌──────▼─────┐  ┌──────▼─────────┐
│  Next.js API │  │  Websocket │  │  Webhook       │
│  Routes      │  │  Server    │  │  Receiver      │
└───────┬──────┘  └──────┬─────┘  └──────┬─────────┘
        │                │                │
        └────────────────┼────────────────┘
                         │
┌────────────────────────┴──────────────────────────────────┐
│                    Business Logic Layer                    │
├────────────────────────────────────────────────────────────┤
│  • Auth Service       • Lead Service      • AI Service     │
│  • Tenant Service     • Call Service      • Queue Service  │
│  • Booking Service    • Message Service   • Billing Service│
└────────────────────────┬──────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┬──────────────┐
        │                │                │              │
┌───────▼──────┐  ┌──────▼─────┐  ┌──────▼─────┐  ┌─────▼──────┐
│  PostgreSQL  │  │   Redis    │  │  S3/R2     │  │  BullMQ    │
│  (Prisma)    │  │  (Cache)   │  │  (Storage) │  │  (Jobs)    │
└──────────────┘  └────────────┘  └────────────┘  └────────────┘
                         │
┌────────────────────────┴──────────────────────────────────┐
│                  External Services Layer                   │
├────────────────────────────────────────────────────────────┤
│  • Vapi (Voice AI)         • Google Calendar              │
│  • Twilio (Voice/SMS)      • Microsoft Graph              │
│  • SendGrid (Email)        • Stripe (Payments)            │
│  • OpenAI (NLP)            • Sentry (Monitoring)          │
└────────────────────────────────────────────────────────────┘
```

---

## Database Schema (Prisma)

### Core Tables

#### 1. Tenants (Multi-Tenant Isolation)
```prisma
model Tenant {
  id              String   @id @default(cuid())
  name            String
  subdomain       String   @unique
  plan            Plan     @default(TIER_1)
  status          TenantStatus @default(ACTIVE)

  // Settings
  settings        Json     // Voice persona, disclaimers, etc.
  branding        Json     // Colors, logo, etc.

  // Credits & Billing
  credits         Int      @default(0)
  stripeCustomerId String?

  // Relations
  users           User[]
  locations       Location[]
  phoneNumbers    PhoneNumber[]
  leads           Lead[]
  appointments    Appointment[]
  callLogs        CallLog[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([subdomain])
  @@index([status])
}

enum Plan {
  TIER_1  // Lead Qualifier + Appointment Setter ($99/mo)
  TIER_2  // + Basic AI Receptionist ($249/mo)
  TIER_3  // + Advanced Receptionist ($349/mo)
}

enum TenantStatus {
  TRIAL
  ACTIVE
  SUSPENDED
  CANCELLED
}
```

#### 2. Users (RBAC)
```prisma
model User {
  id              String   @id @default(cuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  email           String   @unique
  name            String
  role            UserRole @default(STAFF)

  // Auth
  hashedPassword  String?
  emailVerified   DateTime?
  image           String?

  // Permissions
  permissions     Json     // Granular permissions
  departments     Json     // Department assignments

  // Relations
  sessions        Session[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([email])
}

enum UserRole {
  SUPER_ADMIN  // Platform admin
  TENANT_ADMIN // Business owner
  MANAGER      // Location manager
  STAFF        // Front desk, billing, etc.
  AGENT        // Sales rep
}
```

#### 3. Locations
```prisma
model Location {
  id              String   @id @default(cuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  name            String
  address         Json     // Structured address
  timezone        String

  // Contact
  email           String?
  phone           String?

  // Settings
  businessHours   Json     // M-F 9-5, etc.
  holidays        Json     // Holiday schedule
  parkingPhoto    String?  // S3 URL
  directions      String?

  // Relations
  phoneNumbers    PhoneNumber[]
  calendars       Calendar[]
  appointments    Appointment[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
}
```

#### 4. Phone Numbers
```prisma
model PhoneNumber {
  id              String   @id @default(cuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  locationId      String?
  location        Location? @relation(fields: [locationId], references: [id])

  number          String   @unique
  provider        String   // "twilio"
  sid             String?  // Provider ID

  // Assignment
  department      String?  // "front_desk", "billing", etc.
  purpose         String?  // "inbound", "outbound", "both"

  // Status
  status          PhoneStatus @default(ACTIVE)

  // Relations
  callLogs        CallLog[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([number])
}

enum PhoneStatus {
  ACTIVE
  PORTING
  DISCONNECTED
}
```

#### 5. Calendars
```prisma
model Calendar {
  id              String   @id @default(cuid())
  tenantId        String
  locationId      String
  location        Location @relation(fields: [locationId], references: [id], onDelete: Cascade)

  provider        String   // "google", "microsoft"
  externalId      String   // Calendar ID from provider

  name            String
  email           String?  // Calendar owner

  // Sync
  syncToken       String?
  lastSyncedAt    DateTime?

  // Settings
  settings        Json     // Buffer times, slot duration, etc.

  // Relations
  appointments    Appointment[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@unique([provider, externalId])
  @@index([tenantId])
  @@index([locationId])
}
```

#### 6. Leads
```prisma
model Lead {
  id              String   @id @default(cuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Basic Info
  firstName       String?
  lastName        String?
  email           String?
  phone           String   // Primary contact
  company         String?

  // Qualification
  status          LeadStatus @default(NEW)
  disposition     LeadDisposition?
  score           Int      @default(0)

  // Source
  source          String?  // "spreadsheet", "inbound", "website"
  campaign        String?

  // Data
  customFields    Json     // Flexible fields
  tags            String[]

  // Suppression
  doNotContact    Boolean  @default(false)
  doNotContactReason String?

  // Relations
  callLogs        CallLog[]
  appointments    Appointment[]
  messages        Message[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([phone])
  @@index([email])
  @@index([status])
}

enum LeadStatus {
  NEW
  CONTACTED
  QUALIFIED
  BOOKED
  CONVERTED
  LOST
  DNC
}

enum LeadDisposition {
  GREEN   // Real, reachable, valuable
  YELLOW  // Correct contact, but "don't call again"
  RED     // Fake, disconnected, wrong
}
```

#### 7. Appointments
```prisma
model Appointment {
  id              String   @id @default(cuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  locationId      String
  location        Location @relation(fields: [locationId], references: [id])

  calendarId      String
  calendar        Calendar @relation(fields: [calendarId], references: [id])

  leadId          String?
  lead            Lead?    @relation(fields: [leadId], references: [id])

  // Timing
  startTime       DateTime
  endTime         DateTime
  timezone        String

  // Details
  type            String   // "consultation", "follow_up", etc.
  status          AppointmentStatus @default(SCHEDULED)

  // Patient Info
  patientName     String
  patientPhone    String
  patientEmail    String?

  // Intake
  reason          String?
  symptoms        Json?
  duration        String?  // "3 days", "2 weeks"
  urgency         Int      @default(1) // 1-5

  // Provider Data
  externalId      String?  // Calendar event ID
  notes           String?

  // Reminders
  remindersSent   Json     @default("[]")
  confirmed       Boolean  @default(false)

  // Relations
  callLogs        CallLog[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([locationId])
  @@index([calendarId])
  @@index([leadId])
  @@index([startTime])
  @@index([status])
}

enum AppointmentStatus {
  SCHEDULED
  CONFIRMED
  RESCHEDULED
  CANCELLED
  NO_SHOW
  COMPLETED
}
```

#### 8. Call Logs
```prisma
model CallLog {
  id              String   @id @default(cuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  phoneNumberId   String?
  phoneNumber     PhoneNumber? @relation(fields: [phoneNumberId], references: [id])

  leadId          String?
  lead            Lead?    @relation(fields: [leadId], references: [id])

  appointmentId   String?
  appointment     Appointment? @relation(fields: [appointmentId], references: [id])

  // Call Details
  direction       CallDirection
  from            String
  to              String
  duration        Int      // seconds

  // Status
  status          CallStatus
  outcome         String?  // "booked", "voicemail", "transferred", etc.

  // AI Data
  vapiCallId      String?  @unique
  transcript      String?  @db.Text
  summary         String?  @db.Text
  sentiment       String?  // "positive", "neutral", "negative"
  intent          String?  // "schedule", "billing", "emergency", etc.
  confidence      Float?   // 0-1

  // Recording
  recordingUrl    String?
  recordingDuration Int?

  // Metadata
  metadata        Json     @default("{}")

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([leadId])
  @@index([vapiCallId])
  @@index([createdAt])
}

enum CallDirection {
  INBOUND
  OUTBOUND
}

enum CallStatus {
  INITIATED
  RINGING
  ANSWERED
  COMPLETED
  FAILED
  BUSY
  NO_ANSWER
  CANCELLED
}
```

#### 9. Messages (SMS/Email)
```prisma
model Message {
  id              String   @id @default(cuid())
  tenantId        String

  leadId          String?
  lead            Lead?    @relation(fields: [leadId], references: [id])

  // Message Details
  type            MessageType
  direction       MessageDirection

  // Contact
  to              String
  from            String

  // Content
  subject         String?  // Email only
  body            String   @db.Text
  templateId      String?

  // Status
  status          MessageStatus
  providerMessageId String?

  // Metadata
  metadata        Json     @default("{}")

  sentAt          DateTime?
  deliveredAt     DateTime?
  openedAt        DateTime?
  clickedAt       DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([leadId])
  @@index([type])
  @@index([createdAt])
}

enum MessageType {
  SMS
  EMAIL
}

enum MessageDirection {
  INBOUND
  OUTBOUND
}

enum MessageStatus {
  QUEUED
  SENT
  DELIVERED
  FAILED
  BOUNCED
}
```

#### 10. Knowledge Base
```prisma
model KnowledgeItem {
  id              String   @id @default(cuid())
  tenantId        String

  // Content
  question        String
  answer          String   @db.Text
  category        String?

  // Source
  source          String?  // "website", "manual", "faq"
  sourceUrl       String?

  // Status
  status          KnowledgeStatus @default(DRAFT)
  confidence      Float?   // 0-1

  // Usage
  usageCount      Int      @default(0)
  lastUsedAt      DateTime?

  // Vector Embedding (for semantic search)
  embedding       Float[]? // pgvector

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId])
  @@index([category])
  @@index([status])
}

enum KnowledgeStatus {
  DRAFT
  APPROVED
  ARCHIVED
}
```

#### 11. Usage & Credits
```prisma
model UsageLog {
  id              String   @id @default(cuid())
  tenantId        String

  // Usage Type
  type            UsageType
  quantity        Int      // Credits consumed

  // Context
  callLogId       String?
  messageId       String?

  // Metadata
  details         Json

  createdAt       DateTime @default(now())

  @@index([tenantId])
  @@index([type])
  @@index([createdAt])
}

enum UsageType {
  VOICE_TOKENS
  SMS_SEGMENT
  EMAIL_SEND
  STORAGE_GB
  API_CALL
}
```

---

## API Structure

### API Route Organization
```
/api
├── /auth
│   ├── /signup                 POST  - Create account
│   ├── /login                  POST  - Login
│   ├── /logout                 POST  - Logout
│   └── /verify                 POST  - Verify email
├── /tenants
│   ├── /[id]                   GET, PATCH, DELETE
│   ├── /[id]/settings          GET, PATCH
│   ├── /[id]/branding          GET, PATCH
│   └── /[id]/users             GET, POST
├── /locations
│   ├── /                       GET, POST
│   ├── /[id]                   GET, PATCH, DELETE
│   └── /[id]/hours             GET, PATCH
├── /leads
│   ├── /                       GET, POST
│   ├── /[id]                   GET, PATCH, DELETE
│   ├── /upload                 POST  - CSV upload
│   ├── /bulk                   POST  - Bulk create
│   └── /export                 GET   - CSV export
├── /campaigns
│   ├── /                       GET, POST
│   ├── /[id]                   GET, PATCH, DELETE
│   ├── /[id]/start             POST
│   └── /[id]/pause             POST
├── /calls
│   ├── /                       GET
│   ├── /[id]                   GET
│   ├── /[id]/transcript        GET
│   ├── /[id]/recording         GET
│   └── /stats                  GET
├── /appointments
│   ├── /                       GET, POST
│   ├── /[id]                   GET, PATCH, DELETE
│   ├── /[id]/reschedule        POST
│   ├── /[id]/cancel            POST
│   └── /availability           GET
├── /messages
│   ├── /sms                    POST
│   ├── /email                  POST
│   └── /templates              GET, POST, PATCH, DELETE
├── /calendars
│   ├── /                       GET, POST
│   ├── /[id]/sync              POST
│   └── /[id]/events            GET
├── /knowledge
│   ├── /                       GET, POST
│   ├── /[id]                   PATCH, DELETE
│   ├── /search                 GET
│   └── /crawl                  POST - Crawl website
├── /integrations
│   ├── /twilio                 GET, POST
│   ├── /sendgrid               GET, POST
│   ├── /google                 GET, POST
│   ├── /stripe                 GET, POST
│   └── /webhooks               POST - Receive webhooks
├── /billing
│   ├── /usage                  GET
│   ├── /credits                GET, POST
│   ├── /invoices               GET
│   └── /subscription           GET, PATCH
├── /analytics
│   ├── /dashboard              GET
│   ├── /calls                  GET
│   ├── /leads                  GET
│   └── /appointments           GET
└── /webhooks
    ├── /vapi                   POST - Vapi events
    ├── /twilio                 POST - Twilio events
    ├── /stripe                 POST - Stripe events
    └── /calendar               POST - Calendar webhooks
```

---

## Frontend Architecture

### App Structure (Next.js 14 App Router)
```
/app
├── (auth)
│   ├── login
│   ├── signup
│   └── onboarding          # Multi-step onboarding
├── (dashboard)
│   ├── dashboard           # Main dashboard
│   ├── leads               # Lead management
│   ├── campaigns           # Campaign management
│   ├── calls               # Call logs
│   ├── appointments        # Appointment calendar
│   ├── messages            # SMS/Email inbox
│   ├── knowledge           # Knowledge base editor
│   ├── analytics           # Reports & metrics
│   ├── settings
│   │   ├── general
│   │   ├── locations
│   │   ├── integrations
│   │   ├── billing
│   │   └── team
│   └── layout.tsx          # Dashboard layout
├── /api                    # API routes
├── layout.tsx              # Root layout
└── page.tsx                # Landing page
```

### Component Library Structure
```
/components
├── /ui                     # Base components (shadcn/ui)
│   ├── button.tsx
│   ├── input.tsx
│   ├── select.tsx
│   ├── dialog.tsx
│   └── ...
├── /forms                  # Form components
│   ├── lead-form.tsx
│   ├── appointment-form.tsx
│   └── ...
├── /data-display
│   ├── call-log-table.tsx
│   ├── lead-list.tsx
│   ├── calendar-view.tsx
│   └── ...
├── /charts
│   ├── call-stats.tsx
│   ├── conversion-funnel.tsx
│   └── ...
├── /layout
│   ├── sidebar.tsx
│   ├── header.tsx
│   └── mobile-nav.tsx
└── /features              # Feature-specific components
    ├── /onboarding
    ├── /voice-call
    ├── /appointment-booking
    └── ...
```

---

## State Management

### Zustand Stores
```typescript
// stores/auth-store.ts
interface AuthState {
  user: User | null;
  tenant: Tenant | null;
  setUser: (user: User) => void;
  logout: () => void;
}

// stores/call-store.ts
interface CallState {
  activeCall: Call | null;
  callHistory: Call[];
  startCall: (to: string) => Promise<void>;
  endCall: () => void;
}

// stores/ui-store.ts
interface UIState {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  notifications: Notification[];
  addNotification: (notification: Notification) => void;
}
```

### React Query Hooks
```typescript
// hooks/use-leads.ts
export function useLeads(filters?: LeadFilters) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: () => fetchLeads(filters),
  });
}

// hooks/use-appointments.ts
export function useAppointments(date?: Date) {
  return useQuery({
    queryKey: ['appointments', date],
    queryFn: () => fetchAppointments(date),
  });
}
```

---

## Capacitor Integration

### capacitor.config.ts
```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kehi.secretary',
  appName: 'KEHi AI Secretary',
  webDir: 'out', // Next.js static export
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#000000',
      showSpinner: true,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
```

### Native Plugins Used
```typescript
// Capacitor Core
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Camera } from '@capacitor/camera';
import { Device } from '@capacitor/device';
import { Haptics } from '@capacitor/haptics';
import { Network } from '@capacitor/network';
import { StatusBar } from '@capacitor/status-bar';
import { PushNotifications } from '@capacitor/push-notifications';

// Third-Party
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
```

---

## Security Architecture

### Multi-Tenant Isolation
```typescript
// middleware.ts - Tenant isolation middleware
export function withTenant(handler: NextApiHandler) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const session = await getServerSession(req, res, authOptions);

    if (!session?.user?.tenantId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Inject tenantId into request
    (req as any).tenantId = session.user.tenantId;

    return handler(req, res);
  };
}
```

### Row-Level Security (Prisma Middleware)
```typescript
prisma.$use(async (params, next) => {
  const tenantId = /* get from context */;

  // Inject tenant filter on all queries
  if (params.model && params.action === 'findMany') {
    params.args.where = {
      ...params.args.where,
      tenantId,
    };
  }

  return next(params);
});
```

---

## Performance Optimization

### Caching Strategy
```typescript
// Redis cache for frequently accessed data
const cache = {
  tenantSettings: { ttl: 300 }, // 5 minutes
  userPermissions: { ttl: 600 }, // 10 minutes
  knowledgeBase: { ttl: 1800 }, // 30 minutes
  appointments: { ttl: 60 }, // 1 minute
};
```

### Database Optimization
- Connection pooling (PgBouncer)
- Read replicas for analytics
- Indexed columns for common queries
- Materialized views for complex aggregations

---

## Deployment Architecture

### Production Stack
```
┌─────────────────────────────────────────┐
│   Cloudflare CDN + DDoS Protection      │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│   Vercel Edge Network (Next.js)         │
│   - Auto-scaling                        │
│   - Edge functions                      │
│   - Image optimization                  │
└──────────────┬──────────────────────────┘
               │
      ┌────────┼────────┐
      │                 │
┌─────▼──────┐   ┌──────▼──────┐
│  Supabase  │   │   Redis     │
│  Postgres  │   │   (Upstash) │
│  - Primary │   │   - Cache   │
│  - Replicas│   │   - Session │
└────────────┘   └─────────────┘
```

---

## Next Steps for Implementation

1. **Environment Setup** (Day 1)
   - Initialize Next.js project
   - Setup Prisma + PostgreSQL
   - Configure Capacitor
   - Install dependencies

2. **Database & Auth** (Days 2-3)
   - Create Prisma schema
   - Run migrations
   - Implement NextAuth.js
   - Setup tenant middleware

3. **Core UI** (Days 4-5)
   - Design system (Tailwind config)
   - Base components (shadcn/ui)
   - Dashboard layout
   - Mobile-responsive navigation

4. **First Feature: Onboarding** (Days 6-7)
   - Signup flow
   - Tenant creation
   - Website crawler
   - Initial setup wizard

5. **Voice Integration** (Week 2)
   - Vapi SDK integration
   - Call handling logic
   - Real-time transcription
   - Voice persona configuration

Ready to proceed? Let me know if you want me to:
1. Start with project initialization
2. Create detailed database migrations
3. Build the design system
4. Or focus on a specific module first
