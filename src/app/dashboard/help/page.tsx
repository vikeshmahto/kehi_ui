"use client";

import React, { useState, useMemo } from "react";
import { Search, Mail, HelpCircle, FileText, Zap, Clock, ChevronDown, ExternalLink } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface FAQ {
  q: string;
  a: string | React.ReactNode;
}

interface Category {
  id: string;
  icon: string;
  label: string;
  faqs: FAQ[];
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const categories: Category[] = [
  {
    id: "getting-started",
    icon: "🚀",
    label: "Getting Started",
    faqs: [
      {
        q: "What is KEHi AI Secretary?",
        a: (
          <div>
            <p>KEHi AI Secretary is an intelligent, AI-powered receptionist platform built for modern businesses. It automates appointment scheduling, patient/client communication, intake form collection, follow-ups, and much more — all without manual effort.</p>
            <br />
            <p><strong>Why use it?</strong> Instead of hiring a full-time receptionist, KEHi handles inbound and outbound calls, sends SMS/email reminders, collects intake forms, and keeps your calendar organized 24/7.</p>
            <br />
            <p><strong>To get started:</strong></p>
            <ol>
              <li>Sign up at the registration page.</li>
              <li>Complete the onboarding wizard to set up your business profile.</li>
              <li>Connect your phone number and email settings.</li>
              <li>Configure your AI assistant in the <strong>AI Config</strong> section.</li>
              <li>Your AI receptionist is now live!</li>
            </ol>
            <br />
            <p><em>Example: A dental clinic can sign up, set business hours, connect a Twilio number, and have the AI answering booking calls the same day.</em></p>
          </div>
        ),
      },
      {
        q: "How do I log in to my account?",
        a: (
          <div>
            <p>Visit your platform URL and click <strong>Login</strong>. Enter your registered email and password. If you are a staff member, use the <strong>Staff Login</strong> link provided by your administrator.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to the Login page.</li>
              <li>Enter your email address and password.</li>
              <li>Click <strong>Sign In</strong>.</li>
              <li>You will be redirected to your Dashboard.</li>
            </ol>
            <br />
            <p><em>Tip: If you forgot your password, use the "Forgot Password" link on the login page to receive a reset link by email.</em></p>
          </div>
        ),
      },
      {
        q: "What do I need to set up before using the system?",
        a: (
          <div>
            <p>Before your AI receptionist can go live, complete the following steps in order:</p>
            <ol>
              <li><strong>Business Profile</strong> — Add your business name, address, and contact details under <em>Profile</em>.</li>
              <li><strong>Services</strong> — Add the services you offer (e.g., "Initial Consultation – 30 min").</li>
              <li><strong>Schedule</strong> — Set your available working hours and days.</li>
              <li><strong>Staff</strong> — Add team members and assign roles.</li>
              <li><strong>Templates</strong> — Create SMS and email templates for confirmations and reminders.</li>
              <li><strong>AI Config</strong> — Configure the AI persona, voice, tone, and greeting.</li>
              <li><strong>Integrations</strong> — Connect Twilio, SendGrid, Stripe, and any other services.</li>
            </ol>
            <br />
            <p><em>Example: A law firm would set their consultation services, working hours (Mon–Fri 9am–5pm), configure attorney staff members, and set up an AI persona named "Alex" before going live.</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "account-setup",
    icon: "⚙️",
    label: "Account Setup",
    faqs: [
      {
        q: "How do I set up my business profile?",
        a: (
          <div>
            <p>Your business profile is the foundation of the system. The AI uses this information when speaking with callers.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Profile</strong>.</li>
              <li>Enter your business name, address, phone number, and email.</li>
              <li>Upload your business logo.</li>
              <li>Set your timezone.</li>
              <li>Click <strong>Save Changes</strong>.</li>
            </ol>
            <br />
            <p><em>Example: "ABC Medical Clinic, located at 123 Main St, open Monday to Friday."</em></p>
          </div>
        ),
      },
      {
        q: "How do I add my services?",
        a: (
          <div>
            <p>Services are the appointment types that clients can book. The AI uses your service list to schedule appointments correctly.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Services</strong>.</li>
              <li>Click <strong>Add New Service</strong>.</li>
              <li>Enter service name, duration, and price.</li>
              <li>Assign to a department or staff member if needed.</li>
              <li>Save the service.</li>
            </ol>
            <br />
            <p><em>Example: "Initial Consultation – 30 minutes – $150".</em></p>
          </div>
        ),
      },
      {
        q: "How do I add and manage staff members?",
        a: (
          <div>
            <p>Staff members can log in to the staff dashboard to manage their own appointments and availability.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Staff</strong>.</li>
              <li>Click <strong>Add Staff Member</strong>.</li>
              <li>Enter their name, email, role, and assign services.</li>
              <li>The system will send them a login invitation.</li>
            </ol>
            <br />
            <p><em>Example: Add "Dr. Smith" as a provider and assign the "Medical Consultation" service to their profile.</em></p>
          </div>
        ),
      },
      {
        q: "How do I set my business hours and schedule?",
        a: (
          <div>
            <p>Business hours determine when appointments can be booked. The AI will only offer slots within these hours.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Schedule</strong>.</li>
              <li>Toggle each day ON or OFF.</li>
              <li>Set the start and end time for each active day.</li>
              <li>Add any recurring breaks (e.g., lunch 12pm–1pm).</li>
              <li>Save the schedule.</li>
            </ol>
            <br />
            <p><em>Example: Monday–Friday, 9:00 AM – 5:00 PM, with a 30-minute lunch break.</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "dashboard",
    icon: "📊",
    label: "Dashboard Overview",
    faqs: [
      {
        q: "What can I see on the main Dashboard?",
        a: (
          <div>
            <p>The Dashboard is your central command center. It shows a real-time summary of your business activity.</p>
            <br />
            <p><strong>Key panels you will see:</strong></p>
            <ul>
              <li><strong>Today's Appointments</strong> — Upcoming bookings for the day.</li>
              <li><strong>Recent Calls</strong> — Inbound and outbound AI call activity.</li>
              <li><strong>Credit Balance</strong> — Remaining AI call and SMS credits.</li>
              <li><strong>Pending Tasks</strong> — Action items requiring your attention.</li>
              <li><strong>Analytics Summary</strong> — Conversion rates, no-shows, and revenue.</li>
            </ul>
            <br />
            <p><em>Example: You log in Monday morning and instantly see 5 appointments for the day, 12 calls handled overnight by the AI, and 3 intake forms awaiting review.</em></p>
          </div>
        ),
      },
      {
        q: "How do I view and manage appointments?",
        a: (
          <div>
            <p>The Appointments section shows all booked, confirmed, cancelled, and no-show appointments.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Appointments</strong>.</li>
              <li>Use filters to search by date, status, or client name.</li>
              <li>Click any appointment to view full details.</li>
              <li>Use the action buttons to Confirm, Reschedule, or Cancel.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "What are Credits and how do I top them up?",
        a: (
          <div>
            <p>Credits are the currency used to power AI calls, SMS messages, and voice minutes. Each outbound call or SMS deducts a small number of credits.</p>
            <br />
            <p><strong>To purchase credits:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Credits</strong>.</li>
              <li>Choose a credit package.</li>
              <li>Review the total cost including applicable taxes.</li>
              <li>Confirm with your saved payment method.</li>
            </ol>
            <br />
            <p><em>Tip: Set up auto top-up to avoid service interruptions when credits run low.</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "forms",
    icon: "📋",
    label: "Forms / Intake Forms",
    faqs: [
      {
        q: "What is an Intake Form?",
        a: (
          <div>
            <p>An Intake Form is a digital form sent to clients before their appointment to collect important information (e.g., medical history, consent, personal details). This saves time at the appointment and keeps your records organized.</p>
            <br />
            <p><strong>Why use it?</strong> Instead of paper forms, clients fill out everything online before they arrive, reducing wait times and manual data entry.</p>
            <br />
            <p><em>Example: A physiotherapy clinic sends an intake form after booking asking about injury history, medications, and consent to treatment.</em></p>
          </div>
        ),
      },
      {
        q: "How do I create an Intake Form?",
        a: (
          <div>
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Forms</strong>.</li>
              <li>Click <strong>Create New Form</strong>.</li>
              <li>Add a form title and description.</li>
              <li>Add fields: text, dropdown, checkboxes, date pickers, signature fields, etc.</li>
              <li>Mark required fields as mandatory.</li>
              <li>Click <strong>Save & Publish</strong>.</li>
            </ol>
            <br />
            <p><em>Example: Create a "New Patient Intake" form with fields for full name, date of birth, insurance number, reason for visit, and a consent checkbox.</em></p>
          </div>
        ),
      },
      {
        q: "How do I attach an Intake Form to a service?",
        a: (
          <div>
            <p>You can link a specific form to a specific service so it is automatically sent to clients who book that service.</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Services</strong> and open the service.</li>
              <li>Find the <strong>Intake Form</strong> field.</li>
              <li>Select the form from the dropdown list.</li>
              <li>Save the service.</li>
            </ol>
            <br />
            <p><em>Now, whenever a client books this service, the intake form link is automatically included in their confirmation message.</em></p>
          </div>
        ),
      },
      {
        q: "How is the Intake Form automatically sent to clients?",
        a: (
          <div>
            <p>The system sends the intake form in two scenarios automatically:</p>
            <ol>
              <li><strong>At booking confirmation</strong> — Immediately after a client books an appointment, the confirmation SMS or email includes a link to the intake form.</li>
              <li><strong>With the 24-hour reminder</strong> — The reminder message sent 24 hours before the appointment also re-includes the form link in case the client hasn't filled it out yet.</li>
            </ol>
            <br />
            <p><strong>What you need to ensure:</strong></p>
            <ul>
              <li>The intake form is attached to the service.</li>
              <li>Your booking confirmation and reminder templates include the <code>{"{{intake_form_url}}"}</code> variable.</li>
              <li>Email/SMS notifications are enabled.</li>
            </ul>
          </div>
        ),
      },
      {
        q: "Why is the intake form link missing from the client's message?",
        a: (
          <div>
            <p>This is a common issue. Check the following:</p>
            <ol>
              <li><strong>Form not attached to service</strong> — Go to Services and confirm a form is selected.</li>
              <li><strong>Template missing variable</strong> — Open your SMS/Email template and ensure <code>{"{{intake_form_url}}"}</code> is in the message body.</li>
              <li><strong>Form not published</strong> — Go to Forms and make sure the form status is <em>Published</em>, not <em>Draft</em>.</li>
              <li><strong>Automation not enabled</strong> — Check Dashboard → Flows to ensure the booking confirmation automation is active.</li>
            </ol>
          </div>
        ),
      },
    ],
  },
  {
    id: "email",
    icon: "✉️",
    label: "Email Notifications",
    faqs: [
      {
        q: "How do email notifications work?",
        a: (
          <div>
            <p>The system sends automated emails to clients at key moments: booking confirmations, reminders (24-hour and 1-hour), cancellations, and follow-ups. Emails are sent via <strong>SendGrid</strong> using your configured sender address.</p>
            <br />
            <p><strong>To enable email notifications:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Integrations</strong> and connect your SendGrid account.</li>
              <li>Verify your sending domain in SendGrid.</li>
              <li>Go to <strong>Dashboard → Templates</strong> and create or edit email templates.</li>
              <li>Go to <strong>Dashboard → Flows</strong> and activate the desired email automations.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "Why are my emails not being sent?",
        a: (
          <div>
            <p>If emails are not reaching clients, check these common causes:</p>
            <ol>
              <li><strong>SendGrid not connected</strong> — Go to Integrations and verify the SendGrid API key is entered correctly.</li>
              <li><strong>Sender domain not verified</strong> — Log into your SendGrid account and verify your sending domain (DNS records must be added).</li>
              <li><strong>Email template inactive</strong> — Go to Templates → Email and ensure the template is active.</li>
              <li><strong>Automation flow disabled</strong> — Go to Flows and check that the relevant trigger (e.g., "Booking Confirmed") has an active email action linked.</li>
              <li><strong>Client email missing</strong> — Check the appointment record to confirm the client has a valid email address.</li>
              <li><strong>Insufficient credits</strong> — Check your credit balance; some email actions consume credits.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "How do I create or edit an email template?",
        a: (
          <div>
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Templates</strong>.</li>
              <li>Click the <strong>Email</strong> tab.</li>
              <li>Click <strong>New Template</strong> or select an existing one to edit.</li>
              <li>Set the Subject line and compose the body using the rich text editor.</li>
              <li>Insert dynamic variables like <code>{"{{client_name}}"}</code>, <code>{"{{appointment_date}}"}</code>, <code>{"{{intake_form_url}}"}</code>.</li>
              <li>Click <strong>Save</strong>.</li>
            </ol>
            <br />
            <p><em>Example template subject: "Your appointment is confirmed, {"{{client_name}}"}!"</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "sms",
    icon: "💬",
    label: "SMS Notifications",
    faqs: [
      {
        q: "How does SMS messaging work?",
        a: (
          <div>
            <p>SMS messages are sent via <strong>Twilio</strong> using your connected phone number. The system automatically sends texts for booking confirmations, reminders, cancellations, and follow-ups based on your automation flows.</p>
            <br />
            <p><strong>Requirements:</strong></p>
            <ul>
              <li>A Twilio account connected in Integrations.</li>
              <li>A Twilio phone number assigned to your account.</li>
              <li>Active SMS templates in Templates → SMS.</li>
              <li>Active automation flows in Dashboard → Flows.</li>
            </ul>
          </div>
        ),
      },
      {
        q: "Why is my SMS template not working?",
        a: (
          <div>
            <p>Common reasons an SMS template may fail to send:</p>
            <ol>
              <li><strong>Twilio not connected</strong> — Go to Integrations, verify Account SID and Auth Token are correct.</li>
              <li><strong>No phone number assigned</strong> — Ensure a Twilio number is purchased and assigned in Integrations.</li>
              <li><strong>Template not active</strong> — Open the template in Templates → SMS and toggle it to <em>Active</em>.</li>
              <li><strong>Missing merge variable</strong> — Check that all variables in the template (e.g., <code>{"{{client_name}}"}</code>) are valid and spelled correctly.</li>
              <li><strong>Client phone number invalid</strong> — Verify the client's phone number is in E.164 format (e.g., +1XXXXXXXXXX for US numbers).</li>
              <li><strong>Automation flow not triggered</strong> — Go to Flows and check the trigger event is properly configured.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "How do I add dynamic variables to an SMS template?",
        a: (
          <div>
            <p>Dynamic variables are placeholders that get replaced with real data when the message is sent.</p>
            <br />
            <p><strong>Common variables:</strong></p>
            <ul>
              <li><code>{"{{client_name}}"}</code> — Client's full name</li>
              <li><code>{"{{appointment_date}}"}</code> — Date of the appointment</li>
              <li><code>{"{{appointment_time}}"}</code> — Time of the appointment</li>
              <li><code>{"{{business_name}}"}</code> — Your business name</li>
              <li><code>{"{{intake_form_url}}"}</code> — Link to the intake form</li>
              <li><code>{"{{cancel_link}}"}</code> — Self-service cancellation link</li>
            </ul>
            <br />
            <p><em>Example: "Hi {"{{client_name}}"}, your appointment at {"{{business_name}}"} is confirmed for {"{{appointment_date}}"} at {"{{appointment_time}}"}. Please fill out your intake form: {"{{intake_form_url}}"}."</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "ai-config",
    icon: "🤖",
    label: "AI Configuration",
    faqs: [
      {
        q: "What is the AI Configuration section?",
        a: (
          <div>
            <p>The AI Configuration section lets you personalise your AI receptionist. You can customize how it sounds, what it says, and how it behaves when speaking with callers.</p>
            <br />
            <p><strong>What you can configure:</strong></p>
            <ul>
              <li><strong>AI Name</strong> — Give your AI a name (e.g., "Alex").</li>
              <li><strong>Voice</strong> — Choose from multiple text-to-speech voices.</li>
              <li><strong>Tone</strong> — Professional, friendly, formal, casual.</li>
              <li><strong>Greeting</strong> — What the AI says when it answers a call.</li>
              <li><strong>Pacing</strong> — Speed of speech.</li>
              <li><strong>Pronunciation</strong> — Custom words and how the AI should say them.</li>
            </ul>
          </div>
        ),
      },
      {
        q: "How do I change the AI's voice or greeting?",
        a: (
          <div>
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → AI Config</strong>.</li>
              <li>Under <strong>Voice Settings</strong>, click the dropdown and preview available voices.</li>
              <li>Select your preferred voice.</li>
              <li>Under <strong>Greeting</strong>, type what the AI should say when a call is answered.</li>
              <li>Set the tone (e.g., Professional) and pacing.</li>
              <li>Click <strong>Save Configuration</strong>.</li>
            </ol>
            <br />
            <p><em>Example greeting: "Thank you for calling ABC Clinic! My name is Alex. How can I help you today?"</em></p>
          </div>
        ),
      },
      {
        q: "How does the AI handle inbound calls?",
        a: (
          <div>
            <p>When a call comes in to your Twilio number, the AI answers automatically and guides the caller through a natural conversation. It can:</p>
            <ul>
              <li>Book new appointments</li>
              <li>Check existing appointment details</li>
              <li>Cancel or reschedule appointments</li>
              <li>Answer FAQs from your Knowledge Base</li>
              <li>Transfer to a human staff member if needed</li>
            </ul>
            <br />
            <p>All calls are recorded (with compliance settings) and logged in <strong>Dashboard → Calls</strong>.</p>
          </div>
        ),
      },
      {
        q: "How do I add knowledge to the AI?",
        a: (
          <div>
            <p>The AI uses a Knowledge Base to answer questions about your business (e.g., parking, pricing, FAQs).</p>
            <br />
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Knowledge</strong>.</li>
              <li>Click <strong>Add Entry</strong>.</li>
              <li>Enter a question and detailed answer.</li>
              <li>Save. The AI will begin using it immediately.</li>
            </ol>
            <br />
            <p><em>Example: Q: "Is there parking available?" A: "Yes, we have free parking in our lot on the north side of the building."</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "integrations",
    icon: "🔗",
    label: "Integrations",
    faqs: [
      {
        q: "What integrations are available?",
        a: (
          <div>
            <p>KEHi AI Secretary integrates with the following services:</p>
            <ul>
              <li><strong>Twilio</strong> — Phone calls and SMS messaging</li>
              <li><strong>SendGrid</strong> — Email delivery</li>
              <li><strong>Stripe</strong> — Payment processing and credit purchases</li>
              <li><strong>Vapi</strong> — AI voice assistant engine</li>
              <li><strong>n8n</strong> — Advanced workflow automations</li>
              <li><strong>Google Calendar</strong> — Appointment syncing (if configured)</li>
            </ul>
          </div>
        ),
      },
      {
        q: "How do I connect Twilio?",
        a: (
          <div>
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Log in to your <a href="https://www.twilio.com" target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>Twilio account</a>.</li>
              <li>Copy your <strong>Account SID</strong> and <strong>Auth Token</strong> from the Twilio Console.</li>
              <li>In KEHi, go to <strong>Dashboard → Integrations</strong>.</li>
              <li>Paste the credentials into the Twilio fields.</li>
              <li>Select or purchase a Twilio phone number.</li>
              <li>Click <strong>Save & Verify</strong>.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "How do I connect SendGrid for email?",
        a: (
          <div>
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Log in to your <a href="https://app.sendgrid.com" target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>SendGrid account</a>.</li>
              <li>Go to Settings → API Keys → Create API Key (Full Access).</li>
              <li>Copy the API key.</li>
              <li>In KEHi, go to <strong>Dashboard → Integrations</strong>.</li>
              <li>Paste the key into the SendGrid field and enter your sender email.</li>
              <li>Verify your sender identity inside SendGrid (check DNS settings).</li>
            </ol>
          </div>
        ),
      },
    ],
  },
  {
    id: "reset",
    icon: "🔄",
    label: "Reset / Master Reset",
    faqs: [
      {
        q: "What is the Master Reset function?",
        a: (
          <div>
            <p>The <strong>Master Reset</strong> is a powerful administrative tool that clears all configuration data and returns your account to a clean slate. This is useful when you want to restart your setup from scratch — for example, if you are re-configuring the system for a new business structure.</p>
            <br />
            <p><strong>⚠️ Warning:</strong> This action is irreversible. It will delete:</p>
            <ul>
              <li>All templates (SMS, Email, Voice)</li>
              <li>All automation flows</li>
              <li>All AI configuration settings</li>
              <li>All services, staff assignments, and schedules</li>
              <li>All knowledge base entries</li>
            </ul>
            <br />
            <p>Appointment history and client records are <strong>not deleted</strong> by default to preserve your business data.</p>
          </div>
        ),
      },
      {
        q: "How do I perform a Master Reset?",
        a: (
          <div>
            <p><strong>Steps:</strong></p>
            <ol>
              <li>Go to <strong>Dashboard → Profile</strong> (or Settings, depending on your plan).</li>
              <li>Scroll to the bottom and find the <strong>Danger Zone</strong> section.</li>
              <li>Click <strong>Master Reset</strong>.</li>
              <li>Read the warning carefully and type your confirmation phrase.</li>
              <li>Click <strong>Confirm Reset</strong>.</li>
            </ol>
            <br />
            <p><em>After the reset, you will be guided through the onboarding wizard again to rebuild your configuration.</em></p>
          </div>
        ),
      },
      {
        q: "Can I undo a Master Reset?",
        a: (
          <div>
            <p><strong>No.</strong> A Master Reset cannot be undone. All deleted configuration data is permanently removed from the system.</p>
            <br />
            <p><strong>Best practice before resetting:</strong></p>
            <ol>
              <li>Export or screenshot your current template content.</li>
              <li>Note your current AI configuration settings.</li>
              <li>Export your automation flow structure from the Flows section.</li>
            </ol>
            <br />
            <p><em>If you only want to reset a specific section (e.g., just templates), consider deleting items individually instead of performing a full Master Reset.</em></p>
          </div>
        ),
      },
    ],
  },
  {
    id: "troubleshooting",
    icon: "🛠️",
    label: "Troubleshooting",
    faqs: [
      {
        q: "The AI is not answering calls — what should I check?",
        a: (
          <div>
            <p>Work through this checklist:</p>
            <ol>
              <li><strong>Twilio webhook</strong> — Ensure your Twilio number's Voice webhook URL points to your KEHi API endpoint.</li>
              <li><strong>Vapi connected</strong> — Go to Integrations and verify Vapi credentials are saved.</li>
              <li><strong>AI Config saved</strong> — Confirm the AI configuration has been saved in Dashboard → AI Config.</li>
              <li><strong>Credits available</strong> — Insufficient credits will prevent calls from being handled.</li>
              <li><strong>Business hours</strong> — If calls come in outside business hours and you have "after hours" disabled, the AI will not answer. Check Schedule settings.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "Clients are not receiving their appointment reminders — how do I fix this?",
        a: (
          <div>
            <p>Check the following:</p>
            <ol>
              <li><strong>Reminder automation is enabled</strong> — Go to Flows and confirm "24-hour reminder" and "1-hour reminder" flows are active.</li>
              <li><strong>Template assigned</strong> — Each reminder flow must have a valid SMS or email template attached.</li>
              <li><strong>Client contact info</strong> — Verify the client's phone and email are saved on the appointment record.</li>
              <li><strong>Cron jobs running</strong> — The reminder system runs on a scheduled background job. If your server restarted recently, the job may need to be restarted by your administrator.</li>
              <li><strong>SendGrid/Twilio limits</strong> — Check with your provider for any sending restrictions or outages.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "Intake form is attached to the service but not being sent — why?",
        a: (
          <div>
            <p>This is the most common intake form issue. Verify:</p>
            <ol>
              <li>The form is <strong>Published</strong> (not Draft) in Dashboard → Forms.</li>
              <li>The form is <strong>selected on the service</strong> in Dashboard → Services.</li>
              <li>Your booking confirmation <strong>template contains</strong> <code>{"{{intake_form_url}}"}</code>.</li>
              <li>The booking confirmation <strong>automation is active</strong> in Dashboard → Flows.</li>
              <li>The client was sent a <strong>confirmation message</strong> — check the Messages log.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "Outbound calls are dropping immediately — what is wrong?",
        a: (
          <div>
            <p>If calls are answered but drop within 0–2 seconds:</p>
            <ol>
              <li><strong>AI greeting blank</strong> — Go to AI Config and ensure the greeting message is not empty.</li>
              <li><strong>Vapi assistant ID missing</strong> — The system must have a valid Vapi assistant assigned. Check Integrations.</li>
              <li><strong>Phone number format</strong> — The destination number must be in E.164 format (e.g., +12125551234). Check for missing country codes.</li>
              <li><strong>Twilio credentials invalid</strong> — Re-verify your Twilio Account SID and Auth Token.</li>
            </ol>
          </div>
        ),
      },
      {
        q: "Why are no-show follow-ups not being sent?",
        a: (
          <div>
            <p>No-show follow-ups are sent automatically after a missed appointment. If they are not being sent:</p>
            <ol>
              <li><strong>No-show flow enabled</strong> — Go to Flows and check the no-show trigger is active.</li>
              <li><strong>Appointment marked as No-Show</strong> — The system only triggers this after an appointment status is updated to "No Show". Verify the appointment record.</li>
              <li><strong>No-show cron job running</strong> — This is a background scheduled task. Contact support if you suspect the job has stopped.</li>
            </ol>
          </div>
        ),
      },
    ],
  },
  {
    id: "support",
    icon: "🎧",
    label: "Contact Support",
    faqs: [
      {
        q: "How do I contact the support team?",
        a: (
          <div>
            <p>Our support team is available to assist you. Here are the ways to reach us:</p>
            <ul>
              <li><strong>Email:</strong> support@kehi.ai</li>
              <li><strong>Live Chat:</strong> Click the chat bubble in the bottom-right corner of the dashboard.</li>
              <li><strong>Support Ticket:</strong> Submit a detailed ticket at <em>Dashboard → Help → Submit a Ticket</em>.</li>
            </ul>
            <br />
            <p><strong>Support hours:</strong> Monday – Friday, 9:00 AM – 6:00 PM (EST).</p>
            <br />
            <p><em>For urgent issues outside of business hours, send an email with "URGENT" in the subject line and we will respond as soon as possible.</em></p>
          </div>
        ),
      },
      {
        q: "What information should I include when contacting support?",
        a: (
          <div>
            <p>To help us resolve your issue quickly, please provide:</p>
            <ol>
              <li>Your <strong>account email</strong> or business name.</li>
              <li>A <strong>description of the issue</strong> — what you were trying to do and what happened instead.</li>
              <li>Any <strong>error messages</strong> you received (screenshots are helpful).</li>
              <li>The <strong>date and time</strong> the issue occurred.</li>
              <li>Steps you have already tried to resolve the issue.</li>
            </ol>
          </div>
        ),
      },
    ],
  },
];

// ─── Component ─────────────────────────────────────────────────────────────────
export default function HelpCenterPage() {
  const [activeCategory, setActiveCategory] = useState<string>(categories[0].id);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const currentCategory = categories.find((c) => c.id === activeCategory)!;

  const filteredFaqs = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();
    const results: { category: string; faq: FAQ }[] = [];
    categories.forEach((cat) => {
      cat.faqs.forEach((faq) => {
        if (faq.q.toLowerCase().includes(q)) {
          results.push({ category: cat.label, faq });
        }
      });
    });
    return results;
  }, [searchQuery]);

  const toggleFaq = (id: string) => {
    setOpenFaq((prev) => (prev === id ? null : id));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300 pb-20">
      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 dark:from-blue-900 dark:via-indigo-950 dark:to-slate-950 px-6 py-6 md:py-10 text-center">
        {/* Animated background elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-20">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-400 rounded-full blur-3xl animate-pulse delay-700"></div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 mb-4 animate-fadeIn">
            <img src="/KEHi%2C%20Logo%20(1).png" alt="KEHi Logo" className="h-6 md:h-7 w-auto object-contain" />
            <div className="h-4 w-px bg-white/20 mx-1"></div>
            <span className="text-[9px] md:text-[10px] font-black text-white uppercase tracking-[0.2em]">Help Center</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white mb-3 tracking-tight animate-fadeIn" style={{ animationDelay: '100ms' }}>
            Empower Your Business
          </h1>
          <p className="text-sm md:text-base text-blue-100 max-w-xl mx-auto mb-6 leading-relaxed opacity-90 animate-fadeIn" style={{ animationDelay: '200ms' }}>
            Empower your business with AI. Find detailed guides, FAQ answers, and troubleshooting steps to master the platform.
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative group animate-fadeIn" style={{ animationDelay: '300ms' }}>
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none transition-transform group-focus-within:scale-110">
              <Search className="w-6 h-6 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Search help topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-6 py-3 rounded-xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-lg border-none text-slate-900 dark:text-white text-sm md:text-base shadow-2xl shadow-indigo-500/20 dark:shadow-black/40 focus:ring-4 focus:ring-blue-500/50 outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* ── Stats Bar ── */}
      <div className="bg-white/80 dark:bg-slate-900/50 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/50 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-2 flex justify-center md:justify-between items-center gap-8 flex-wrap">
          <div className="hidden md:flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm font-medium">
            {/* <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> */}
            {/* System Status: Operational */}
          </div>
          <div className="flex gap-8 md:gap-12 flex-wrap justify-center">
            {[
              ["11", "Categories", HelpCircle],
              [categories.reduce((s, c) => s + c.faqs.length, 0).toString(), "Guides", FileText],
              ["24/7", "AI Support", Zap],
              ["< 2h", "Expert Help", Mail]
            ].map(([val, label, Icon]) => (
              <div key={label as string} className="text-center group">
                <div className="flex items-center justify-center gap-1.5 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                  <span className="text-xl font-bold">{val as string}</span>
                  {Icon && <Icon className="w-4 h-4" />}
                </div>
                <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{label as string}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="max-w-7xl mx-auto px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10">

        {/* ── Sidebar Navigation ── */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="bg-white dark:bg-slate-900/80 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none">
            <h3 className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4 px-3">Knowledge Hub</h3>
            <div className="space-y-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => { setActiveCategory(cat.id); setSearchQuery(""); setOpenFaq(null); window.scrollTo({ top: 400, behavior: 'smooth' }); }}
                  className={`flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl text-left transition-all duration-300 ${activeCategory === cat.id
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 scale-[1.02]"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-indigo-600 dark:hover:text-white"
                    }`}
                >
                  <span className="text-xl grayscale-[0.5] group-hover:grayscale-0 transition-all">{cat.icon}</span>
                  <span className="text-sm font-bold flex-1">{cat.label}</span>
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${activeCategory === cat.id ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                    }`}>
                    {cat.faqs.length}
                  </span>
                </button>
              ))}
            </div>
          </div>
          {/*
          <div className="mt-6 p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white border border-slate-700 shadow-2xl hidden lg:block">
            <h4 className="text-lg font-bold mb-2">Need a demo?</h4>
            <p className="text-slate-400 text-xs leading-relaxed mb-4">See how KEHi can transform your business workflows in real-time.</p>
            <button className="w-full py-3 bg-white text-slate-900 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-50 transition-colors">Book a Call</button>
          </div> */}
        </aside>

        {/* ── FAQ Content ── */}
        <main className="space-y-8 animate-fadeIn">
          {filteredFaqs ? (
            /* ── Search Results ── */
            <div className="space-y-6">
              <div className="flex items-end justify-between border-b dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Search Results</h2>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">Found {filteredFaqs.length} results for &ldquo;{searchQuery}&rdquo;</p>
                </div>
                <button onClick={() => setSearchQuery("")} className="text-sm font-bold text-indigo-600 hover:underline">Clear Search</button>
              </div>

              {filteredFaqs.length === 0 ? (
                <div className="py-20 text-center bg-white dark:bg-slate-900/50 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                  <div className="flex justify-center mb-6">
                    <Search className="w-16 h-16 text-slate-300 dark:text-slate-700" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No matching guides found</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">Try using more general keywords like "SMS" or "Email" to find what you're looking for.</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {filteredFaqs.map((result, i) => (
                    <FaqCard key={i} faq={result.faq} badge={result.category} id={`search-${i}`} open={openFaq === `search-${i}`} toggle={toggleFaq} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ── Category Header & FAQs ── */
            <div className="space-y-8">
              <div className="flex flex-col md:flex-row md:items-center gap-6 p-8 rounded-3xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="w-20 h-20 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-5xl shadow-inner uppercase">
                  {currentCategory.icon}
                </div>
                <div className="flex-1">
                  <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none mb-2">
                    {currentCategory.label}
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    {currentCategory.faqs.length} essential guides to help you master this section.
                  </p>
                </div>
              </div>

              <div className="grid gap-4">
                {currentCategory.faqs.map((faq, i) => (
                  <FaqCard key={i} faq={faq} id={`${currentCategory.id}-${i}`} open={openFaq === `${currentCategory.id}-${i}`} toggle={toggleFaq} />
                ))}
              </div>
            </div>
          )}

          {/* ── Still Need Help? ── */}
          <div className="relative group p-1 mt-12">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[2rem] blur opacity-25 group-hover:opacity-40 transition-opacity"></div>
            <div className="relative bg-white dark:bg-slate-900 rounded-[1.9rem] p-8 md:p-12 text-center border border-slate-100 dark:border-slate-800">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 mb-6 animate-bounce shadow-inner">
                <Mail className="w-10 h-10" />
              </div>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">Haven't found what you need?</h3>
              <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto mb-10 text-lg leading-relaxed">
                Connect with our technical support team. We're dedicated to helping you scale your AI operations efficiently.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <a
                  href="mailto:support@kehi.ai"
                  className="w-full sm:w-auto px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-500/30 transition-all hover:scale-105 active:scale-95 uppercase tracking-widest text-sm"
                >
                  Contact Support
                </a>
                <button
                  onClick={() => { setActiveCategory("support"); setSearchQuery(""); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="w-full sm:w-auto px-10 py-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-black rounded-2xl transition-all uppercase tracking-widest text-sm"
                >
                  View Support Policy
                </button>
              </div>
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-10 border-t border-slate-100 dark:border-slate-800">
                {[
                  { icon: Mail, text: "support@kehi.ai", sub: "Priority Email" },
                  { icon: Clock, text: "9am – 6pm EST", sub: "Business Hours" },
                  { icon: Zap, text: "< 2h Response", sub: "Average Wait" }
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center">
                    <div className="text-indigo-600 dark:text-indigo-400 mb-2">
                      <item.icon className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-black text-slate-900 dark:text-white leading-tight">{item.text}</span>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">{item.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// ─── FAQ Card Sub-component ────────────────────────────────────────────────────
function FaqCard({ faq, id, open, toggle, badge }: { faq: FAQ; id: string; open: boolean; toggle: (id: string) => void; badge?: string }) {
  return (
    <div
      className={`group transition-all duration-300 rounded-[1.5rem] border ${open
        ? "bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-800 shadow-xl shadow-indigo-500/5 ring-1 ring-indigo-500/20"
        : "bg-white/50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800/50 hover:bg-white dark:hover:bg-slate-900 hover:border-indigo-100 dark:hover:border-slate-700"
        }`}
    >
      <button
        onClick={() => toggle(id)}
        className="w-full px-8 py-7 flex items-center justify-between gap-6 text-left outline-none"
      >
        <div className="flex items-center gap-4 flex-1">
          {badge && (
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest border border-indigo-100/50 dark:border-indigo-800/50">
              {badge}
            </span>
          )}
          <span className={`text-lg font-bold transition-colors ${open ? "text-indigo-600 dark:text-indigo-400" : "text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white"
            }`}>
            {faq.q}
          </span>
        </div>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 ${open ? "bg-indigo-600 text-white rotate-180" : "bg-slate-100 dark:bg-slate-800 text-slate-400 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30 group-hover:text-indigo-600"
          }`}>
          <span className="text-xl leading-none">▾</span>
        </div>
      </button>

      {/* Accordion Content with smooth height transition */}
      <div className={`overflow-hidden transition-all duration-500 ease-in-out ${open ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
        }`}>
        <div className="px-8 pb-8 pt-2">
          <div className="w-full h-px bg-slate-100 dark:bg-slate-800 mb-6"></div>
          <div className="text-slate-600 dark:text-slate-400 leading-relaxed space-y-4">
            {typeof faq.a === "string" ? (
              <p className="text-base">{faq.a}</p>
            ) : (
              <div className="text-base
                [&_p]:mb-4
                [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                [&_li]:mb-2
                [&_strong]:text-slate-900 [&_strong]:dark:text-white [&_strong]:font-black
                [&_em]:italic [&_em]:text-slate-500 [&_em]:dark:text-slate-400">
                {faq.a}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

