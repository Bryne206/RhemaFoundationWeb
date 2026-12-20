# 🌍 Rhema Outreach Foundation Website

A modern outreach and donation platform built for **Rhema Outreach Foundation** to showcase community impact, share outreach stories, and securely receive online donations. 💙

---

## 🔗 Live Website
- Website: https://outreachrhemafoundation.netlify.app

---

# ✨ Features

- Responsive modern design
- Online donation system using Paystack
- Admin dashboard for managing content
- Blog and testimonial management
- Image gallery uploads
- Secure authentication with Supabase
- Mobile-friendly interface

---

# 🛠 Tech Stack

## Frontend
- HTML5
- CSS3
- JavaScript

## Backend & Services
- Supabase
- PostgreSQL
- Paystack Payment Gateway
- Netlify Hosting

---

# 📂 Project Structure

```bash
project/
│
├── assets/
├── css/
├── js/
├── supabase/
│
├── index.html
├── rhema-admin.html
├── dashboard.html
└── README.md
```

---

# 🔐 Admin Access

Admins log in through:

```bash
rhema-admin.html
```

Admin authentication is managed securely with Supabase Auth.

---

# 💳 Donation System

The platform uses **Paystack** for secure online donations.

Supported payment methods include:
- Bank Cards
- Mobile Money
- Digital Wallets

---

# ⚙️ Local Setup

## 1. Clone the Repository

```bash
git clone https://github.com/Bryne206/rhema-foundation.git
```

## 2. Open Project Folder

```bash
cd rhema-foundation
```

## 3. Run the Project

Open `index.html` in your browser  
or use a live server extension.

---

# 🔑 Environment Variables

Create a `supabase.js` file and add:

```javascript
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
```

---

# 🗄 Database and security

The schema and Row Level Security rules live in `supabase/migrations/`.

- **Admins**: only accounts listed in `public.admins` can edit content or see donations and messages. To add one, create the user in Supabase Auth, then run:
  ```sql
  insert into public.admins (user_id) select id from auth.users where email = 'person@example.com';
  ```
  Keep public sign-ups turned off in Supabase Auth settings.
- **Donations** are recorded only by the `verify-payment` edge function, which checks each payment with Paystack first. It needs the `PAYSTACK_SECRET_KEY` secret.
- **Contact messages** are saved to `public.contact_messages` and shown in the dashboard. Formspree still sends an email copy.

---

# 🚀 Deployment

## Frontend
Hosted on:
- Netlify

## Backend
Powered by:
- Supabase

---

# 📸 Screenshots

Add screenshots here later:

```bash
/assets/screenshots/
```

---

# 🤝 Contribution

Contributions, suggestions, and improvements are welcome.

1. Fork the project
2. Create a new branch
3. Commit changes
4. Open a pull request

---

# 📄 License

This project is licensed under the MIT License.

---

### Developed for Rhema Outreach Foundation 💙