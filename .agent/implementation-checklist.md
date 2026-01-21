# KEHi Platform - Implementation Checklist

## 🎯 Project Start: Foundation Phase

This checklist ensures nothing is missed and provides a systematic approach to building the KEHi platform.

---

## ✅ Pre-Development Checklist

### Documentation Review
- [x] Master project plan created
- [x] Technical architecture documented
- [ ] Feature requirements reviewed and approved
- [ ] Capacitor compatibility requirements understood
- [ ] Third-party service accounts prepared

### Environment Preparation
- [ ] Node.js 18+ installed
- [ ] PostgreSQL installed (or cloud provider selected)
- [ ] Redis installed (or Upstash account created)
- [ ] Git repository initialized
- [ ] Development tools configured (VS Code, extensions)

### Service Accounts Setup
- [ ] Vapi account created
- [ ] Twilio account + phone number
- [ ] SendGrid/Gmail API credentials
- [ ] Google Cloud Console project (for Calendar API)
- [ ] Stripe account (test mode)
- [ ] AWS/Cloudflare R2 bucket created
- [ ] Sentry project created

---

## 🚀 Phase 1: Project Initialization (Days 1-2)

### 1.1 Next.js Project Setup
```bash
# Commands to run
npx create-next-app@latest kehi-platform --typescript --tailwind --app --src-dir
cd kehi-platform
npm install
```

**Tasks:**
- [ ] Initialize Next.js 14+ with App Router
- [ ] Configure TypeScript (strict mode)
- [ ] Setup Tailwind CSS with custom config
- [ ] Configure ESLint and Prettier
- [ ] Setup Husky for pre-commit hooks
- [ ] Create .env.example file
- [ ] Configure next.config.js for mobile export

**Files to create:**
- [ ] `.env.example`
- [ ] `tailwind.config.ts` (custom design system)
- [ ] `.eslintrc.json`
- [ ] `.prettierrc`
- [ ] `tsconfig.json` (strict configuration)

### 1.2 Database Setup
```bash
# Install Prisma
npm install prisma @prisma/client
npx prisma init
```

**Tasks:**
- [ ] Install Prisma and dependencies
- [ ] Configure DATABASE_URL in .env
- [ ] Create initial Prisma schema (from architecture.md)
- [ ] Run first migration
- [ ] Seed database with test data
- [ ] Setup Prisma Client singleton

**Files to create:**
- [ ] `prisma/schema.prisma`
- [ ] `prisma/seed.ts`
- [ ] `lib/prisma.ts` (singleton client)
- [ ] `prisma/migrations/` (auto-generated)

### 1.3 Capacitor Setup
```bash
# Install Capacitor
npm install @capacitor/core @capacitor/cli
npx cap init
npm install @capacitor/ios @capacitor/android
```

**Tasks:**
- [ ] Install Capacitor core and CLI
- [ ] Configure capacitor.config.ts
- [ ] Setup iOS platform
- [ ] Setup Android platform
- [ ] Install required plugins:
  - [ ] @capacitor/app
  - [ ] @capacitor/browser
  - [ ] @capacitor/camera
  - [ ] @capacitor/device
  - [ ] @capacitor/haptics
  - [ ] @capacitor/network
  - [ ] @capacitor/status-bar
  - [ ] @capacitor/push-notifications
- [ ] Configure Next.js for static export (when needed)
- [ ] Test: `npx cap sync`

**Files to create:**
- [ ] `capacitor.config.ts`
- [ ] `ios/` folder (generated)
- [ ] `android/` folder (generated)
- [ ] `public/icons/` (app icons)
- [ ] `public/splash/` (splash screens)

### 1.4 Additional Dependencies
```bash
# Core dependencies
npm install \
  next-auth \
  zod \
  react-hook-form \
  @hookform/resolvers \
  zustand \
  @tanstack/react-query \
  axios \
  date-fns \
  clsx \
  tailwind-merge \
  lucide-react

# UI Components (shadcn/ui)
npx shadcn-ui@latest init

# Development dependencies
npm install -D \
  @types/node \
  @types/react \
  @types/react-dom \
  autoprefixer \
  postcss \
  typescript
```

**Tasks:**
- [ ] Install authentication (NextAuth.js)
- [ ] Install form management (React Hook Form + Zod)
- [ ] Install state management (Zustand)
- [ ] Install data fetching (React Query)
- [ ] Install UI component library (shadcn/ui)
- [ ] Install utility libraries
- [ ] Install development tools

---

## 📐 Phase 2: Design System (Days 3-4)

### 2.1 Tailwind Configuration
**File:** `tailwind.config.ts`

**Tasks:**
- [ ] Define color palette (primary, secondary, accent, etc.)
- [ ] Configure typography scale
- [ ] Setup spacing system
- [ ] Add custom breakpoints for mobile (Capacitor-friendly)
- [ ] Configure dark mode
- [ ] Add animations and transitions
- [ ] Setup safe area utilities (for mobile notch)

**Custom Classes to Create:**
```css
/* app/globals.css */
- [ ] CSS variables for theme colors
- [ ] Safe area padding utilities
- [ ] Custom scrollbar styles
- [ ] Loading animations
- [ ] Gradient utilities
- [ ] Glass morphism utilities
```

### 2.2 Base UI Components (shadcn/ui)
**Install these components:**
```bash
npx shadcn-ui@latest add \
  button \
  input \
  label \
  select \
  textarea \
  dialog \
  dropdown-menu \
  popover \
  calendar \
  checkbox \
  radio-group \
  switch \
  tabs \
  toast \
  table \
  card \
  badge \
  avatar \
  separator \
  alert
```

**Tasks:**
- [ ] Install and customize each component
- [ ] Ensure touch-friendly sizes (min 44px)
- [ ] Test on mobile viewport
- [ ] Create component demo page

### 2.3 Layout Components
**Files to create:**
- [ ] `components/layout/dashboard-layout.tsx`
- [ ] `components/layout/sidebar.tsx`
- [ ] `components/layout/header.tsx`
- [ ] `components/layout/mobile-nav.tsx`
- [ ] `components/layout/page-header.tsx`
- [ ] `components/layout/empty-state.tsx`

**Features:**
- [ ] Responsive sidebar (collapsible on mobile)
- [ ] Mobile-first navigation
- [ ] Safe area handling
- [ ] Bottom navigation for mobile
- [ ] Breadcrumbs
- [ ] Page transitions

---

## 🔐 Phase 3: Authentication & Multi-Tenancy (Days 5-7)

### 3.1 NextAuth.js Setup
**File:** `app/api/auth/[...nextauth]/route.ts`

**Tasks:**
- [ ] Configure NextAuth with credentials provider
- [ ] Add Google OAuth provider
- [ ] Add Microsoft provider (optional)
- [ ] Setup session strategy (JWT)
- [ ] Create custom sign-in page
- [ ] Create sign-up page
- [ ] Implement email verification
- [ ] Setup password reset flow
- [ ] Add 2FA support (optional for Phase 2)

**Database:**
- [ ] Create User, Session, Account tables (if not using JWT)
- [ ] Add email verification tokens table
- [ ] Add password reset tokens table

### 3.2 Tenant Middleware
**File:** `middleware.ts`

**Tasks:**
- [ ] Create tenant isolation middleware
- [ ] Detect tenant from subdomain (multi-tenant SaaS)
- [ ] Fallback to tenant selection for non-subdomain
- [ ] Inject tenantId into all requests
- [ ] Protect routes based on authentication
- [ ] Redirect logic for onboarding

### 3.3 RBAC System
**Files:**
- [ ] `lib/auth/permissions.ts` - Permission definitions
- [ ] `lib/auth/rbac.ts` - Role-based access control logic
- [ ] `hooks/use-permissions.ts` - Permission checking hook

**Roles to implement:**
- [ ] SUPER_ADMIN (platform admin)
- [ ] TENANT_ADMIN (business owner)
- [ ] MANAGER (location manager)
- [ ] STAFF (front desk)
- [ ] AGENT (sales rep)

**Permissions to implement:**
- [ ] leads:read, leads:write, leads:delete
- [ ] calls:read, calls:make
- [ ] appointments:read, appointments:write
- [ ] settings:read, settings:write
- [ ] billing:read, billing:write
- [ ] users:invite, users:manage

### 3.4 Onboarding Flow
**Files:**
- [ ] `app/(auth)/signup/page.tsx`
- [ ] `app/(auth)/onboarding/page.tsx`
- [ ] `components/onboarding/step-wizard.tsx`
- [ ] `components/onboarding/business-info-step.tsx`
- [ ] `components/onboarding/location-step.tsx`
- [ ] `components/onboarding/integration-step.tsx`
- [ ] `components/onboarding/voice-persona-step.tsx`

**Steps:**
1. [ ] Account creation (email, password, business name)
2. [ ] Email verification
3. [ ] Business information (industry, size)
4. [ ] First location setup (address, hours)
5. [ ] Website URL input → auto-crawl
6. [ ] Voice persona selection
7. [ ] Plan selection (Tier 1/2/3)
8. [ ] Payment setup (Stripe)
9. [ ] Complete & redirect to dashboard

---

## 🌐 Phase 4: Website Crawler & Knowledge Base (Days 8-10)

### 4.1 Web Crawler
**File:** `lib/crawler/website-crawler.ts`

**Tasks:**
- [ ] Install cheerio and puppeteer (optional)
- [ ] Implement sitemap.xml parser
- [ ] Implement robots.txt parser
- [ ] Create HTML extraction logic:
  - [ ] Business name
  - [ ] Services/treatments
  - [ ] Office hours (regex parsing)
  - [ ] FAQs
  - [ ] Staff bios
  - [ ] Contact information
  - [ ] Tone of voice analysis (OpenAI)
- [ ] Handle JavaScript-rendered sites (Puppeteer)
- [ ] Rate limiting and politeness
- [ ] Error handling and retries

**Files:**
- [ ] `lib/crawler/website-crawler.ts`
- [ ] `lib/crawler/content-extractor.ts`
- [ ] `lib/crawler/tone-analyzer.ts`
- [ ] `app/api/knowledge/crawl/route.ts`

### 4.2 Knowledge Base Management
**Files:**
- [ ] `app/(dashboard)/knowledge/page.tsx`
- [ ] `app/api/knowledge/route.ts`
- [ ] `components/knowledge/knowledge-list.tsx`
- [ ] `components/knowledge/knowledge-form.tsx`
- [ ] `components/knowledge/approval-queue.tsx`

**Features:**
- [ ] Display extracted knowledge items
- [ ] Approve/reject workflow
- [ ] Manual add/edit/delete
- [ ] Category management
- [ ] Search functionality
- [ ] Version history
- [ ] Re-crawl scheduler (weekly cron job)

### 4.3 AI Persona Configuration
**File:** `app/(dashboard)/settings/voice-persona/page.tsx`

**Tasks:**
- [ ] Voice tone selector (formal, friendly, professional, casual)
- [ ] Pacing slider (slow, medium, fast)
- [ ] Greeting customization
- [ ] Business hours greeting variants
- [ ] After-hours message
- [ ] Holiday greeting
- [ ] Department-specific greetings
- [ ] Disclaimer management
- [ ] Preview functionality (test with Vapi)

---

## 📞 Phase 5: Voice AI Integration (Vapi) (Days 11-14)

### 5.1 Vapi SDK Setup
**Files:**
- [ ] `lib/vapi/client.ts` - Vapi API client
- [ ] `lib/vapi/assistant.ts` - Assistant management
- [ ] `lib/vapi/calls.ts` - Call handling

**Tasks:**
- [ ] Install Vapi SDK or create REST client
- [ ] Configure API keys
- [ ] Create assistant templates for each tier
- [ ] Implement dynamic prompt generation
- [ ] Setup webhook endpoints for Vapi events

### 5.2 Inbound Call Handling
**Files:**
- [ ] `app/api/webhooks/vapi/route.ts`
- [ ] `lib/call-handlers/inbound.ts`
- [ ] `lib/call-handlers/intent-detector.ts`
- [ ] `lib/call-handlers/faq-handler.ts`
- [ ] `lib/call-handlers/appointment-handler.ts`
- [ ] `lib/call-handlers/transfer-handler.ts`

**Workflows to implement:**
- [ ] Call receive → identify tenant/location
- [ ] Caller lookup (existing lead or new)
- [ ] Business hours check
- [ ] Dynamic greeting
- [ ] Intent detection (schedule, billing, emergency, etc.)
- [ ] FAQ answering
- [ ] Appointment booking flow
- [ ] Live transfer logic
- [ ] Voicemail handling
- [ ] Call summary generation
- [ ] CRM push

### 5.3 Outbound Campaign Dialer
**Files:**
- [ ] `lib/dialer/campaign-dialer.ts`
- [ ] `lib/dialer/call-scheduler.ts`
- [ ] `jobs/outbound-calling.ts` (BullMQ job)

**Features:**
- [ ] Campaign creation UI
- [ ] Auto-dialer with rate limiting
- [ ] Timezone-aware calling
- [ ] Disconnected number detection
- [ ] Lead qualification flow
- [ ] Appointment offer logic
- [ ] Objection handling
- [ ] Disposition tracking (Green/Yellow/Red)
- [ ] Follow-up scheduling

### 5.4 Call Logging & Transcription
**Files:**
- [ ] `lib/call-handlers/logger.ts`
- [ ] `app/(dashboard)/calls/page.tsx`
- [ ] `app/(dashboard)/calls/[id]/page.tsx`
- [ ] `components/calls/call-log-table.tsx`
- [ ] `components/calls/transcript-viewer.tsx`
- [ ] `components/calls/recording-player.tsx`

**Features:**
- [ ] Save call metadata to database
- [ ] Store transcript
- [ ] Upload recording to S3/R2
- [ ] Sentiment analysis
- [ ] Intent tagging
- [ ] Call outcome tracking
- [ ] Search and filtering
- [ ] Export functionality

---

## 📊 Phase 6: Lead Management (Days 15-17)

### 6.1 Lead Upload & Import
**Files:**
- [ ] `app/(dashboard)/leads/page.tsx`
- [ ] `app/(dashboard)/leads/upload/page.tsx`
- [ ] `app/api/leads/upload/route.ts`
- [ ] `lib/leads/csv-parser.ts`
- [ ] `lib/leads/normalizer.ts`
- [ ] `lib/leads/deduplicator.ts`

**Features:**
- [ ] CSV template download
- [ ] File upload with validation
- [ ] Header mapping interface
- [ ] Preview before import
- [ ] Phone number normalization
- [ ] Email validation
- [ ] Duplicate detection
- [ ] Bulk import
- [ ] Import history

### 6.2 Lead Management UI
**Files:**
- [ ] `app/(dashboard)/leads/[id]/page.tsx`
- [ ] `components/leads/lead-list.tsx`
- [ ] `components/leads/lead-card.tsx`
- [ ] `components/leads/lead-form.tsx`
- [ ] `components/leads/lead-filters.tsx`
- [ ] `components/leads/lead-actions.tsx`

**Features:**
- [ ] List view with pagination
- [ ] Kanban view (New → Contacted → Qualified → Booked)
- [ ] Lead detail page
- [ ] Call history
- [ ] Message history
- [ ] Appointment history
- [ ] Status management (Green/Yellow/Red)
- [ ] Tag management
- [ ] Custom fields
- [ ] Bulk actions (delete, export, assign campaign)

### 6.3 Campaign Management
**Files:**
- [ ] `app/(dashboard)/campaigns/page.tsx`
- [ ] `app/(dashboard)/campaigns/create/page.tsx`
- [ ] `app/(dashboard)/campaigns/[id]/page.tsx`
- [ ] `components/campaigns/campaign-form.tsx`
- [ ] `components/campaigns/script-builder.tsx`
- [ ] `components/campaigns/dialing-rules.tsx`

**Features:**
- [ ] Campaign creation wizard
- [ ] Select leads (from list or filter)
- [ ] Script/prompt configuration
- [ ] Qualifying questions builder
- [ ] Goal definition
- [ ] Dialing schedule (time windows, timezone)
- [ ] Retry policy
- [ ] Start/pause/stop controls
- [ ] Real-time progress dashboard
- [ ] Campaign analytics

---

## 📅 Phase 7: Scheduling & Calendar (Days 18-21)

### 7.1 Calendar Integration
**Files:**
- [ ] `lib/calendar/google-calendar.ts`
- [ ] `lib/calendar/microsoft-calendar.ts`
- [ ] `lib/calendar/calendar-sync.ts`
- [ ] `app/api/calendars/route.ts`
- [ ] `app/api/calendars/[id]/sync/route.ts`

**Tasks:**
- [ ] Google Calendar OAuth setup
- [ ] Microsoft Graph OAuth setup
- [ ] Calendar list retrieval
- [ ] Event sync (webhook + polling)
- [ ] Availability checking
- [ ] Create/update/delete events
- [ ] Handle sync conflicts
- [ ] Store sync tokens

### 7.2 Appointment Booking Flow
**Files:**
- [ ] `app/(dashboard)/appointments/page.tsx`
- [ ] `app/(dashboard)/appointments/book/page.tsx`
- [ ] `app/api/appointments/route.ts`
- [ ] `app/api/appointments/availability/route.ts`
- [ ] `components/appointments/calendar-view.tsx`
- [ ] `components/appointments/time-slot-picker.tsx`
- [ ] `components/appointments/booking-form.tsx`

**Features:**
- [ ] Calendar view (day, week, month)
- [ ] Appointment type configuration (duration, buffer, fields)
- [ ] Availability calculation
- [ ] Slot suggestion (next available)
- [ ] Booking form with intake
- [ ] Double-booking prevention (mutex lock)
- [ ] Automatic calendar sync
- [ ] Confirmation email/SMS

### 7.3 Appointment Management
**Files:**
- [ ] `app/(dashboard)/appointments/[id]/page.tsx`
- [ ] `components/appointments/appointment-detail.tsx`
- [ ] `components/appointments/reschedule-dialog.tsx`
- [ ] `components/appointments/cancel-dialog.tsx`

**Features:**
- [ ] View appointment details
- [ ] Edit appointment
- [ ] Reschedule flow
- [ ] Cancellation flow
- [ ] No-show marking
- [ ] Waitlist management
- [ ] Patient intake review
- [ ] Call/message history

### 7.4 Reminders & Notifications
**Files:**
- [ ] `jobs/appointment-reminders.ts` (BullMQ job)
- [ ] `lib/notifications/reminder-scheduler.ts`

**Tasks:**
- [ ] Setup cron job (every 5 minutes)
- [ ] Query upcoming appointments
- [ ] Send reminder 24h before (SMS + Email)
- [ ] Send reminder 1h before (SMS)
- [ ] Send confirmation prompt
- [ ] Track reminder status
- [ ] Handle responses ("Confirm", "Reschedule", "Cancel")

---

## 💬 Phase 8: Messaging (SMS & Email) (Days 22-24)

### 8.1 Twilio SMS Integration
**Files:**
- [ ] `lib/messaging/twilio-sms.ts`
- [ ] `app/api/webhooks/twilio/route.ts`
- [ ] `app/api/messages/sms/route.ts`

**Features:**
- [ ] Send SMS
- [ ] Receive SMS (webhook)
- [ ] Two-way messaging
- [ ] Message threading
- [ ] Opt-in/opt-out handling
- [ ] STOP/START keyword handling
- [ ] Link shortening
- [ ] MMS support (images)

### 8.2 Email Integration (SendGrid/Gmail)
**Files:**
- [ ] `lib/messaging/sendgrid-email.ts`
- [ ] `lib/messaging/gmail-email.ts`
- [ ] `app/api/webhooks/sendgrid/route.ts`
- [ ] `app/api/messages/email/route.ts`

**Features:**
- [ ] Send transactional emails
- [ ] HTML email templates
- [ ] Receive emails (webhook or IMAP)
- [ ] Email threading (reply tracking)
- [ ] Attachment support
- [ ] Unsubscribe handling
- [ ] Bounce/complaint handling
- [ ] Email analytics (open, click tracking)

### 8.3 Template Management
**Files:**
- [ ] `app/(dashboard)/messages/templates/page.tsx`
- [ ] `app/api/messages/templates/route.ts`
- [ ] `components/messages/template-editor.tsx`

**Features:**
- [ ] Template library (SMS & Email)
- [ ] Variable substitution ({{firstName}}, {{appointmentTime}}, etc.)
- [ ] Template categories (reminder, confirmation, follow-up)
- [ ] Preview functionality
- [ ] Version history
- [ ] A/B testing (optional)

### 8.4 Inbox & Messaging UI
**Files:**
- [ ] `app/(dashboard)/messages/page.tsx`
- [ ] `app/(dashboard)/messages/[leadId]/page.tsx`
- [ ] `components/messages/message-list.tsx`
- [ ] `components/messages/message-thread.tsx`
- [ ] `components/messages/compose-message.tsx`

**Features:**
- [ ] Unified inbox (SMS + Email)
- [ ] Message threads grouped by lead
- [ ] Real-time updates (WebSocket or polling)
- [ ] Compose and send messages
- [ ] Search and filtering
- [ ] Unread badge count
- [ ] Mobile-optimized chat interface

---

## 📝 Phase 9: Intake & Case Management (Days 25-26)

### 9.1 Dynamic Intake Forms
**Files:**
- [ ] `app/(dashboard)/settings/intake-forms/page.tsx`
- [ ] `components/intake/form-builder.tsx`
- [ ] `lib/intake/form-renderer.ts`

**Features:**
- [ ] Drag-and-drop form builder
- [ ] Field types (text, select, radio, checkbox, date, file)
- [ ] Conditional logic
- [ ] Required fields
- [ ] Validation rules
- [ ] Service type customization
- [ ] Save and version forms

### 9.2 Intake Capture (Voice & Web)
**Files:**
- [ ] `lib/intake/voice-intake-handler.ts`
- [ ] `lib/intake/form-submission-handler.ts`

**Workflows:**
- [ ] Voice intake (AI conversation → structured data)
- [ ] Web form intake (patient fills out)
- [ ] SMS intake (text-based form)
- [ ] Pre-appointment intake reminder

**Data to capture:**
- [ ] Name, phone, email
- [ ] Reason for visit
- [ ] Symptoms/pain area
- [ ] Duration of issue
- [ ] Urgency level (1-5)
- [ ] Insurance information (optional)
- [ ] Consent acknowledgements

### 9.3 Case Routing & Triage
**Files:**
- [ ] `lib/intake/router.ts`
- [ ] `lib/intake/urgency-detector.ts`

**Features:**
- [ ] Intent-based routing (billing vs clinical vs admin)
- [ ] Department assignment
- [ ] Priority scoring
- [ ] Emergency detection (chest pain, suicidal ideation, etc.)
- [ ] Escalation triggers
- [ ] Staff assignment
- [ ] Task creation

---

## 🔗 Phase 10: Integrations & Automation (Days 27-28)

### 10.1 CRM Integrations
**Files:**
- [ ] `lib/integrations/airtable.ts`
- [ ] `lib/integrations/google-sheets.ts`
- [ ] `lib/integrations/hubspot.ts`
- [ ] `lib/integrations/salesforce.ts`

**Features:**
- [ ] OAuth setup for each CRM
- [ ] Contact sync
- [ ] Appointment push
- [ ] Call log push
- [ ] Custom field mapping
- [ ] Two-way sync (optional)

### 10.2 Webhook & Automation Platform
**Files:**
- [ ] `app/api/webhooks/zapier/route.ts`
- [ ] `lib/webhooks/webhook-emitter.ts`
- [ ] `app/(dashboard)/settings/webhooks/page.tsx`

**Events to emit:**
- [ ] call.started
- [ ] call.ended
- [ ] appointment.booked
- [ ] appointment.cancelled
- [ ] lead.qualified
- [ ] message.received
- [ ] emergency.detected

**Platforms to support:**
- [ ] Zapier
- [ ] n8n (self-hosted)
- [ ] Make (Integromat)
- [ ] Custom webhooks (HMAC signed)

### 10.3 File Storage (S3/R2)
**Files:**
- [ ] `lib/storage/s3-client.ts`
- [ ] `lib/storage/file-uploader.ts`

**Use cases:**
- [ ] Call recordings
- [ ] Intake documents
- [ ] Insurance cards
- [ ] Parking lot photos
- [ ] User avatars
- [ ] Branding assets

---

## 💳 Phase 11: Billing & Credits (Days 29-31)

### 11.1 Stripe Integration
**Files:**
- [ ] `lib/billing/stripe-client.ts`
- [ ] `app/api/webhooks/stripe/route.ts`
- [ ] `app/api/billing/checkout/route.ts`
- [ ] `app/api/billing/portal/route.ts`

**Features:**
- [ ] Create Stripe customer on signup
- [ ] Subscription creation (Tier 1/2/3)
- [ ] Payment method management
- [ ] Upgrade/downgrade flow
- [ ] Subscription cancellation
- [ ] Trial period handling
- [ ] Promo codes
- [ ] Invoice webhooks (payment_succeeded, payment_failed)

### 11.2 Credits System
**Files:**
- [ ] `lib/billing/credits.ts`
- [ ] `lib/billing/usage-meter.ts`
- [ ] `jobs/usage-aggregation.ts`

**Features:**
- [ ] Credits allocation on plan purchase
- [ ] Usage metering:
  - [ ] Voice tokens (2× cost)
  - [ ] SMS segments (per segment)
  - [ ] Email sends (per email)
  - [ ] Storage GB (monthly)
- [ ] Real-time credit consumption
- [ ] Usage alerts (80%, 100%)
- [ ] Auto-top-up (optional)
- [ ] Credit adjustment (admin tool)
- [ ] Overage billing

### 11.3 Billing Dashboard
**Files:**
- [ ] `app/(dashboard)/billing/page.tsx`
- [ ] `components/billing/usage-chart.tsx`
- [ ] `components/billing/invoice-list.tsx`
- [ ] `components/billing/plan-selector.tsx`

**Features:**
- [ ] Current plan display
- [ ] Credits remaining
- [ ] Usage breakdown (voice, SMS, email)
- [ ] Usage trends (chart)
- [ ] Invoice history
- [ ] Payment method management
- [ ] Upgrade/downgrade UI

---

## 📈 Phase 12: Analytics & Reporting (Days 32-33)

### 12.1 Dashboard Metrics
**Files:**
- [ ] `app/(dashboard)/dashboard/page.tsx`
- [ ] `app/api/analytics/dashboard/route.ts`
- [ ] `components/analytics/metric-card.tsx`
- [ ] `components/analytics/calls-chart.tsx`
- [ ] `components/analytics/conversion-funnel.tsx`

**Metrics to display:**
- [ ] Total calls (today, week, month)
- [ ] Missed calls prevented
- [ ] Appointments booked
- [ ] Lead conversion rate
- [ ] Average call duration
- [ ] Top intents
- [ ] Sentiment breakdown
- [ ] Staff workload reduction %

### 12.2 Call Analytics
**Files:**
- [ ] `app/(dashboard)/analytics/calls/page.tsx`
- [ ] `app/api/analytics/calls/route.ts`

**Reports:**
- [ ] Call volume by hour/day/week
- [ ] Call outcomes (booked, voicemail, transferred, etc.)
- [ ] Intent distribution
- [ ] Sentiment analysis
- [ ] Average handling time
- [ ] First call resolution rate

### 12.3 Lead Funnel & Campaigns
**Files:**
- [ ] `app/(dashboard)/analytics/leads/page.tsx`
- [ ] `app/api/analytics/leads/route.ts`

**Reports:**
- [ ] Lead funnel (dialed → reached → qualified → booked)
- [ ] Campaign performance
- [ ] Disposition breakdown (Green/Yellow/Red)
- [ ] Conversion rate by source
- [ ] ROI calculator (optional)

### 12.4 Export & Audit Logs
**Files:**
- [ ] `app/api/analytics/export/route.ts`
- [ ] `app/(dashboard)/settings/audit-logs/page.tsx`

**Features:**
- [ ] CSV export (leads, calls, appointments)
- [ ] Audit log viewer (who changed what, when)
- [ ] GDPR data export (all user data)
- [ ] Scheduled reports (weekly email)

---

## 🛡️ Phase 13: Security & Compliance (Days 34-35)

### 13.1 Security Hardening
**Tasks:**
- [ ] Enable HTTPS only
- [ ] Setup CORS policies
- [ ] Rate limiting (API routes)
- [ ] Input sanitization (XSS prevention)
- [ ] SQL injection prevention (Prisma handles this)
- [ ] CSRF protection
- [ ] API key rotation
- [ ] Environment variable encryption
- [ ] Secrets management (Vercel or AWS Secrets Manager)

### 13.2 Compliance Features
**Files:**
- [ ] `lib/compliance/disclaimer-injector.ts`
- [ ] `lib/compliance/dnc-checker.ts`
- [ ] `lib/compliance/consent-manager.ts`

**Features:**
- [ ] Disclaimer injection (AI conversations)
- [ ] Emergency handling (911 guidance)
- [ ] Do Not Contact (DNC) list
- [ ] Consent capture (call recording, SMS opt-in)
- [ ] Data retention policies
- [ ] GDPR/CCPA tools (data export, deletion)
- [ ] HIPAA preparation (encryption, access logs, BAA)

### 13.3 Error Handling & Monitoring
**Files:**
- [ ] `lib/monitoring/sentry.ts`
- [ ] `lib/monitoring/logger.ts`

**Tasks:**
- [ ] Setup Sentry for error tracking
- [ ] Add custom logging (Winston or Pino)
- [ ] Setup uptime monitoring (UptimeRobot or Pingdom)
- [ ] Configure alerts (Slack, email)
- [ ] Performance monitoring (Vercel Analytics or LogRocket)

---

## 📱 Phase 14: Mobile App (Capacitor) (Days 36-38)

### 14.1 Capacitor Build & Sync
**Tasks:**
- [ ] Configure Next.js for static export (`output: 'export'`)
- [ ] Build: `npm run build`
- [ ] Sync: `npx cap sync`
- [ ] Open iOS: `npx cap open ios`
- [ ] Open Android: `npx cap open android`

### 14.2 Native Features Implementation
**Files:**
- [ ] `lib/capacitor/push-notifications.ts`
- [ ] `lib/capacitor/biometrics.ts`
- [ ] `lib/capacitor/camera.ts`

**Features to implement:**
- [ ] Push notifications (Firebase Cloud Messaging)
- [ ] Phone dialer integration (click to call)
- [ ] Camera access (scan documents, insurance cards)
- [ ] Biometric authentication (Face ID, Touch ID)
- [ ] Background sync (appointments, messages)
- [ ] Deep linking (open app from links)
- [ ] App badges (unread count)
- [ ] Haptic feedback

### 14.3 Platform-Specific UI Adjustments
**Tasks:**
- [ ] Safe area handling (iPhone notch, Android gesture bar)
- [ ] Platform detection (iOS vs Android)
- [ ] Native navigation (back button on Android)
- [ ] Splash screen optimization
- [ ] App icon generation (all sizes)
- [ ] Status bar styling (light/dark)
- [ ] Keyboard behavior (push vs. overlay)

### 14.4 Offline Capability (Optional)
**Files:**
- [ ] `lib/offline/service-worker.ts`
- [ ] `lib/offline/sync-manager.ts`

**Features:**
- [ ] Service worker for caching
- [ ] Offline-first data storage (IndexedDB)
- [ ] Sync queue for offline actions
- [ ] Network status detection
- [ ] Offline UI indicators

### 14.5 App Store Preparation
**Tasks:**
- [ ] Create app store listing (name, description, screenshots)
- [ ] Prepare privacy policy
- [ ] Prepare terms of service
- [ ] Setup Apple Developer account ($99/year)
- [ ] Setup Google Play Console account ($25 one-time)
- [ ] Generate signing certificates
- [ ] Test on TestFlight (iOS)
- [ ] Test on Firebase App Distribution (Android)
- [ ] Submit to App Store review
- [ ] Submit to Google Play review

---

## 🧪 Phase 15: Testing & QA (Days 39-41)

### 15.1 Unit Testing
**Tools:** Jest, React Testing Library

**Files to test:**
- [ ] Utility functions (normalizer, validators, etc.)
- [ ] Service layer (Prisma queries, API clients)
- [ ] Custom hooks (use-permissions, use-leads, etc.)
- [ ] Pure components

**Tasks:**
- [ ] Setup Jest and testing library
- [ ] Write tests for critical functions
- [ ] Achieve >70% code coverage
- [ ] Run tests in CI/CD

### 15.2 Integration Testing
**Tools:** Playwright or Cypress

**Scenarios to test:**
- [ ] User signup and onboarding
- [ ] Lead upload and campaign creation
- [ ] Inbound call handling (mock Vapi webhook)
- [ ] Appointment booking flow
- [ ] SMS and email sending
- [ ] Payment flow (Stripe test mode)
- [ ] Webhook triggers

### 15.3 End-to-End Testing
**Manual testing checklist:**
- [ ] **Web app:**
  - [ ] Responsive design (mobile, tablet, desktop)
  - [ ] Cross-browser (Chrome, Safari, Firefox)
  - [ ] Dark mode
  - [ ] Accessibility (keyboard navigation, screen reader)
- [ ] **Mobile app:**
  - [ ] iOS app (iPhone, iPad)
  - [ ] Android app (phone, tablet)
  - [ ] Push notifications
  - [ ] Deep linking
  - [ ] Offline mode
- [ ] **Voice AI:**
  - [ ] Inbound call test (live)
  - [ ] Outbound call test (live)
  - [ ] Intent detection accuracy
  - [ ] Transfer and voicemail
- [ ] **Integrations:**
  - [ ] Twilio (SMS send/receive)
  - [ ] SendGrid (email send)
  - [ ] Google Calendar (sync, create event)
  - [ ] Stripe (payment, webhook)
  - [ ] Zapier (webhook trigger)

### 15.4 Performance Testing
**Tools:** Lighthouse, WebPageTest, k6 (load testing)

**Tasks:**
- [ ] Lighthouse audit (PWA, Performance, Accessibility, SEO)
- [ ] Page load time < 2 seconds
- [ ] Time to Interactive < 3 seconds
- [ ] API response time < 100ms
- [ ] Load testing (1000 concurrent users)
- [ ] Database query optimization
- [ ] Bundle size optimization (< 500 KB)

---

## 🚀 Phase 16: Deployment & Launch (Days 42-43)

### 16.1 Production Infrastructure Setup
**Tasks:**
- [ ] **Hosting:** Deploy to Vercel (or AWS/Railway)
- [ ] **Database:** Migrate to Supabase or AWS RDS (PostgreSQL)
- [ ] **Redis:** Setup Upstash or ElastiCache
- [ ] **Storage:** Configure AWS S3 or Cloudflare R2
- [ ] **CDN:** Setup Cloudflare
- [ ] **Domain:** Purchase and configure DNS
- [ ] **SSL:** Enable HTTPS (auto with Vercel/Cloudflare)

### 16.2 Environment Configuration
**Tasks:**
- [ ] Create production .env variables
- [ ] Setup Vercel environment variables
- [ ] Configure DATABASE_URL (production)
- [ ] Configure Redis URL
- [ ] Configure S3 credentials
- [ ] Configure Vapi API key
- [ ] Configure Twilio credentials
- [ ] Configure SendGrid API key
- [ ] Configure Stripe keys (live mode)
- [ ] Configure Google/Microsoft OAuth (production redirect URLs)
- [ ] Configure Sentry DSN

### 16.3 Database Migration
**Tasks:**
- [ ] Run Prisma migrations on production database
- [ ] Seed production database with:
  - [ ] Initial tenant (demo account)
  - [ ] Email templates
  - [ ] SMS templates
  - [ ] Knowledge base items (FAQs)
- [ ] Setup database backups (daily)
- [ ] Setup point-in-time recovery

### 16.4 Monitoring & Alerting
**Tasks:**
- [ ] Setup Sentry error tracking
- [ ] Configure uptime monitoring (Pingdom, UptimeRobot)
- [ ] Setup log aggregation (Logtail, DataDog)
- [ ] Configure alert channels (Slack, email, PagerDuty)
- [ ] Setup performance monitoring (Vercel Analytics, LogRocket)
- [ ] Create status page (optional: status.kehi.app)

### 16.5 CI/CD Pipeline
**Tasks:**
- [ ] Setup GitHub Actions or Vercel auto-deploy
- [ ] Configure build pipeline:
  - [ ] Install dependencies
  - [ ] Run linting
  - [ ] Run tests
  - [ ] Build Next.js
  - [ ] Deploy to Vercel
- [ ] Setup staging environment
- [ ] Setup preview deployments (PRs)

### 16.6 Launch Checklist
**Pre-launch:**
- [ ] Final QA pass
- [ ] Performance audit
- [ ] Security audit
- [ ] Accessibility audit
- [ ] Legal review (privacy policy, terms, disclaimers)
- [ ] Customer support setup (help center, chat widget)
- [ ] Documentation (user guides, API docs)
- [ ] Launch announcement (email, social media)

**Launch day:**
- [ ] Monitor error rates
- [ ] Monitor server load
- [ ] Monitor user signups
- [ ] Respond to support tickets
- [ ] Fix critical bugs immediately

**Post-launch:**
- [ ] Gather user feedback
- [ ] Analyze usage metrics
- [ ] Iterate on features
- [ ] Plan next sprint

---

## 📚 Phase 17: Documentation (Ongoing)

### 17.1 Developer Documentation
**Files to create:**
- [ ] `README.md` - Project overview, setup instructions
- [ ] `CONTRIBUTING.md` - Contribution guidelines
- [ ] `docs/ARCHITECTURE.md` - System architecture
- [ ] `docs/API.md` - API reference
- [ ] `docs/DATABASE.md` - Database schema
- [ ] `docs/DEPLOYMENT.md` - Deployment guide
- [ ] `docs/TESTING.md` - Testing guide

### 17.2 User Documentation
**Files to create:**
- [ ] User guide (getting started)
- [ ] Admin guide (tenant management)
- [ ] FAQ
- [ ] Video tutorials (Loom or YouTube)
- [ ] Knowledge base (help center)

### 17.3 API Documentation
**Tools:** Swagger/OpenAPI, Postman

**Tasks:**
- [ ] Document all API endpoints
- [ ] Provide request/response examples
- [ ] Document authentication
- [ ] Document rate limits
- [ ] Provide Postman collection

---

## ✅ Definition of Done

**A feature is considered "done" when:**
1. ✅ Code is written and follows best practices
2. ✅ Unit tests are written and passing
3. ✅ Integration tests are passing (if applicable)
4. ✅ UI is mobile-responsive and accessible
5. ✅ Feature works on iOS and Android (if mobile-relevant)
6. ✅ Code is reviewed and merged
7. ✅ Documentation is updated
8. ✅ No critical bugs or console errors
9. ✅ Performance is acceptable (< 2s load time)
10. ✅ Deployed to staging and tested

---

## 🎯 Success Metrics

### Technical Metrics
- [ ] 99.9% uptime
- [ ] < 2 second page load time
- [ ] < 100ms average API response time
- [ ] > 90% Lighthouse score
- [ ] Zero critical security vulnerabilities

### Business Metrics
- [ ] < 10 minutes to onboard
- [ ] 90%+ call answer rate
- [ ] 80%+ appointment booking success rate
- [ ] 50%+ reduction in staff workload
- [ ] 95%+ customer satisfaction (CSAT)

### Mobile Metrics
- [ ] App launches in < 3 seconds
- [ ] 4.5+ star rating on App Store/Play Store
- [ ] < 5% crash rate
- [ ] 60%+ DAU/MAU (daily active users / monthly active users)

---

## 🚨 Risk Mitigation

### Technical Risks
| Risk | Mitigation |
|------|------------|
| Vapi API downtime | Implement circuit breaker, fallback to voicemail |
| Database scaling issues | Use connection pooling, read replicas |
| Real-time sync conflicts | Implement optimistic locking, conflict resolution |
| Mobile app performance | Profile with React DevTools, optimize bundles |
| Security breach | Regular audits, penetration testing, bug bounty |

### Business Risks
| Risk | Mitigation |
|------|------------|
| Complex onboarding | User testing, video tutorials, live chat support |
| Low AI accuracy | Continuous prompt tuning, human-in-the-loop |
| Compliance (HIPAA) | Legal review, security audit, BAA preparation |
| High churn rate | User interviews, feature requests, proactive support |

---

## 📅 Estimated Timeline

| Phase | Duration | Status |
|-------|----------|--------|
| Phase 1: Foundation | 2 days | ⬜ Not Started |
| Phase 2: Design System | 2 days | ⬜ Not Started |
| Phase 3: Auth & Multi-Tenancy | 3 days | ⬜ Not Started |
| Phase 4: Website Crawler | 3 days | ⬜ Not Started |
| Phase 5: Voice AI (Vapi) | 4 days | ⬜ Not Started |
| Phase 6: Lead Management | 3 days | ⬜ Not Started |
| Phase 7: Scheduling | 4 days | ⬜ Not Started |
| Phase 8: Messaging | 3 days | ⬜ Not Started |
| Phase 9: Intake | 2 days | ⬜ Not Started |
| Phase 10: Integrations | 2 days | ⬜ Not Started |
| Phase 11: Billing | 3 days | ⬜ Not Started |
| Phase 12: Analytics | 2 days | ⬜ Not Started |
| Phase 13: Security | 2 days | ⬜ Not Started |
| Phase 14: Mobile App | 3 days | ⬜ Not Started |
| Phase 15: Testing & QA | 3 days | ⬜ Not Started |
| Phase 16: Deployment | 2 days | ⬜ Not Started |
| **Total** | **43 days** | **0% Complete** |

---

## 🎬 Ready to Start?

**Next actions:**
1. Review and approve this checklist
2. Setup development environment
3. Begin Phase 1: Project Initialization

**Commands to run first:**
```bash
# Navigate to project directory
cd "d:/Ai Secretary/Julian Website"

# Initialize Next.js project
npx create-next-app@latest . --typescript --tailwind --app --src-dir

# Install Prisma
npm install prisma @prisma/client
npx prisma init

# Install Capacitor
npm install @capacitor/core @capacitor/cli
npx cap init

# Install additional dependencies
npm install next-auth zod react-hook-form @hookform/resolvers zustand @tanstack/react-query axios date-fns clsx tailwind-merge lucide-react

# Initialize shadcn/ui
npx shadcn-ui@latest init
```

**Are you ready to proceed with Phase 1?** 🚀
