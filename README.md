# KEHi AI Secretary - Frontend

Modern, mobile-first web application for booking and managing appointments with AI-powered secretary. Built with Next.js 15 and Capacitor 6 for seamless web and mobile deployment.

## 🚀 Features

- ✅ **Mobile-First Design** - Optimized for smartphones with touch-friendly UI
- ✅ **Appointment Booking** - Easy online booking with instant confirmation
- ✅ **Appointment Management** - View, reschedule, and cancel appointments
- ✅ **AI Voice Integration** - Call button to speak with AI secretary
- ✅ **SMS & Email Notifications** - Automatic confirmations and reminders
- ✅ **Progressive Web App** - Installable on any device
- ✅ **Native Mobile Apps** - iOS and Android via Capacitor
- ✅ **Beautiful UI** - Glass morphism, gradients, smooth animations

## 📱 Tech Stack

- **Framework**: Next.js 15 (React 19)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Mobile**: Capacitor 6
- **State Management**: Zustand + React Query
- **Forms**: React Hook Form + Zod
- **Backend API**: Your existing Node.js/Express backend

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create or update `.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3000
```

Replace with your backend URL (for production, use your deployed backend).

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

### 4. Build for Production (Web)

```bash
npm run build
npm start
```

## 📱 Mobile App (Capacitor)

### Initialize Capacitor

```bash
npm run capacitor:init
```

When prompted:
- **App name**: KEHi AI Secretary
- **App ID**: com.kehi.secretary
- **Web directory**: out

### Build for Mobile

```bash
# Build Next.js as static export
CAPACITOR_BUILD=true npm run export

# Sync with Capacitor
npm run capacitor:sync
```

### iOS Development

```bash
npm run capacitor:ios
```

This opens Xcode. Build and run on simulator or device.

**Requirements:**
- macOS
- Xcode 15+
- iOS 13+ target

### Android Development

```bash
npm run capacitor:android
```

This opens Android Studio. Build and run on emulator or device.

**Requirements:**
- Android Studio
- Android SDK 24+
- Gradle

## 📂 Project Structure

```
kehi-frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout (PWA config)
│   │   ├── page.tsx             # Homepage
│   │   ├── book/
│   │   │   └── page.tsx         # Appointment booking form
│   │   └── appointments/
│   │       ├── page.tsx         # Appointments list
│   │       └── [id]/page.tsx    # Appointment detail (TODO)
│   ├── lib/
│   │   ├── api.ts               # API client & services
│   │   └── utils.ts             # Utility functions
│   └── components/              # Reusable components (TODO)
├── public/
│   └── manifest.json            # PWA manifest
├── capacitor.config.ts          # Capacitor configuration
├── tailwind.config.ts           # Tailwind CSS config
├── next.config.ts               # Next.js config
└── package.json
```

## 🔗 Backend Integration

This frontend connects to your existing backend API:

**Base URL**: `NEXT_PUBLIC_API_URL` (from `.env.local`)

**Endpoints Used:**
- `POST /api/appointments/book` - Book appointment
- `GET /api/appointments/check?patient_id=X` - Get appointments
- `POST /api/appointments/reschedule` - Reschedule
- `POST /api/appointments/cancel` - Cancel

**API Client**: `src/lib/api.ts`

## 🎨 Design System

**Colors:**
- Primary: Blue 600 (#2563eb)
- Secondary: Purple 600 (#9333ea)
- Success: Green 600 (#059669)
- Error: Red 600 (#dc2626)

**Typography:**
- Font: System UI stack (optimal for mobile)
- Touch targets: Minimum 44px (iOS HIG compliant)

**Effects:**
- Glass morphism backgrounds
- Smooth transitions (0.3s cubic-bezier)
- Gradient buttons
- Soft shadows

## 📋 TODO / Roadmap

- [ ] Appointment detail page with reschedule/cancel
- [ ] Patient profile page
- [ ] Push notifications (Capacitor)
- [ ] Offline support (service worker)
- [ ] Dark mode
- [ ] Multi-business support (business selection)
- [ ] Admin dashboard
- [ ] Call logs viewer
- [ ] Analytics dashboard
- [ ] In-app calling (SIP/WebRTC)

## 🧪 Testing

### Web Testing
```bash
npm run dev
```

Test on:
- Chrome/Edge (desktop)
- Safari (desktop)
- Chrome (mobile viewport)
- Safari (iOS simulator)

### Mobile Testing

**iOS:**
1. Build: `CAPACITOR_BUILD=true npm run export`
2. Sync: `npm run capacitor:sync`
3. Open Xcode: `npm run capacitor:ios`
4. Run on simulator or device

**Android:**
1. Build: `CAPACITOR_BUILD=true npm run export`
2. Sync: `npm run capacitor:sync`
3. Open Android Studio: `npm run capacitor:android`
4. Run on emulator or device

## 🚢 Deployment

### Web Deployment (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

Or connect your Git repository to Vercel dashboard.

### Mobile Deployment

**iOS (App Store):**
1. Configure signing in Xcode
2. Archive app
3. Upload to App Store Connect
4. Submit for review

**Android (Google Play):**
1. Generate signed APK/AAB in Android Studio
2. Upload to Google Play Console
3. Submit for review

## 📝 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL | `http://localhost:3000` |
| `CAPACITOR_BUILD` | Build for Capacitor (static export) | `false` |

## 🤝 Contributing

1. Create feature branch
2. Make changes
3. Test on web and mobile
4. Submit pull request

## 📄 License

Proprietary - KEHi AI Secretary

## 🆘 Support

Contact: yadunandan.kumar@csharptek.com

---

**Built with ❤️ using Next.js 15 + Capacitor 6**
