# KEHi AI Secretary - Business Configuration Panel

## Project Overview

**Purpose**: Mobile-first admin panel for businesses to onboard and configure their AI voice secretary.

**Target Users**: Business owners, office managers, administrators

**NOT a patient-facing app** - This is the business configuration and management interface.

---

## Core Features

### 1. Authentication
- Business owner signup
- Secure login
- Password reset
- Multi-factor authentication (optional)

### 2. Business Onboarding
- Business profile creation
- Contact information
- Logo/branding upload
- Timezone configuration
- Phone number setup (Twilio)

### 3. AI Voice Agent Configuration
- **Greetings & Pronunciation**
  - Custom greeting messages
  - Pronunciation guide for business/doctor names
  - Tone selection (formal, friendly, professional)

- **Voice Persona**
  - Pacing (slow, medium, fast)
  - Formality level
  - Department-specific greetings

### 4. Services Management
- Add/edit/delete services offered
- Service descriptions
- Service duration
- Categorization

### 5. Availability & Scheduling
- Business hours configuration (per day)
- Holiday schedules
- Break times
- Buffer times between appointments

### 6. Multi-Location Support
- Add multiple locations
- Location-specific settings
- Phone number per location

### 7. Dashboard & Analytics
- Call logs
- Appointment statistics
- AI performance metrics
- Patient feedback

---

## Technical Stack

- **Framework**: Next.js 15 + TypeScript
- **UI**: Tailwind CSS + shadcn/ui
- **Mobile**: Capacitor 6 (iOS + Android)
- **State**: Zustand + React Query
- **Auth**: NextAuth.js
- **Backend**: Your existing Node.js API

---

## Backend Integration

Connecting to your existing backend endpoints:

### Authentication
- `POST /api/auth/signup` - Business signup
- `POST /api/auth/login` - Business login

### Businesses
- `GET /api/businesses/:id` - Get business details
- `PATCH /api/businesses/:id` - Update business
- `POST /api/businesses` - Create business

### Settings
- `GET /api/businesses/:id/settings` - Get AI settings
- `PATCH /api/businesses/:id/settings` - Update AI settings

### Call Logs
- `GET /api/calls?business_id=X` - Get call history

---

## Next Steps

I will now rebuild the entire application as a **Business Configuration Panel** with:
1. Login/Signup pages
2. Business onboarding wizard
3. Dashboard with analytics
4. AI voice configuration
5. Services management
6. Schedule management
7. Settings pages

Ready to proceed?
