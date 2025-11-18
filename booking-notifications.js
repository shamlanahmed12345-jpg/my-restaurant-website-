// Automated Booking Notifications System
// This module handles automated confirmations, reminders, and marketing communications

const NOTIFICATION_STORAGE_KEY = "spice-smile-notifications";
const REMINDER_STORAGE_KEY = "spice-smile-reminders";
const MARKETING_STORAGE_KEY = "spice-smile-marketing";

/**
 * Send automated booking confirmation
 * In production, this would integrate with email/SMS services
 */
function sendBookingConfirmation(booking) {
  const confirmation = {
    id: `confirmation-${Date.now()}`,
    bookingId: booking.id,
    type: 'confirmation',
    recipient: {
      email: booking.customerEmail,
      phone: booking.customerPhone,
      name: booking.customerName
    },
    content: {
      subject: `Reservation Confirmed - ${booking.confirmationCode}`,
      message: generateConfirmationMessage(booking),
      confirmationCode: booking.confirmationCode
    },
    status: 'sent',
    sentAt: new Date().toISOString(),
    scheduledFor: booking.date + ' ' + booking.time
  };

  // Store notification
  const notifications = loadNotifications();
  notifications.push(confirmation);
  saveNotifications(notifications);

  // Log for development (in production, this would send actual email/SMS)
  console.log('📧 Booking Confirmation Sent:', {
    to: booking.customerEmail,
    code: booking.confirmationCode,
    date: booking.date,
    time: booking.time
  });

  // Simulate email sending
  simulateEmailSending(confirmation);
}

/**
 * Schedule reminder notification (24 hours before booking)
 */
function scheduleReminder(booking) {
  const bookingDateTime = new Date(`${booking.date}T${booking.time}:00`);
  const reminderTime = new Date(bookingDateTime.getTime() - 24 * 60 * 60 * 1000); // 24 hours before
  const now = new Date();

  if (reminderTime > now) {
    const reminder = {
      id: `reminder-${Date.now()}`,
      bookingId: booking.id,
      type: 'reminder',
      recipient: {
        email: booking.customerEmail,
        phone: booking.customerPhone,
        name: booking.customerName
      },
      content: {
        subject: `Reminder: Your Reservation Tomorrow - ${booking.confirmationCode}`,
        message: generateReminderMessage(booking)
      },
      status: 'scheduled',
      scheduledFor: reminderTime.toISOString(),
      bookingDate: booking.date,
      bookingTime: booking.time,
      createdAt: new Date().toISOString()
    };

    const reminders = loadReminders();
    reminders.push(reminder);
    saveReminders(reminders);

    // Schedule the reminder (in production, use a job scheduler)
    scheduleReminderExecution(reminder);

    console.log('⏰ Reminder Scheduled:', {
      for: reminderTime.toLocaleString(),
      booking: booking.confirmationCode
    });
  }
}

/**
 * Schedule reminder execution
 * In production, this would use a cron job or scheduled task service
 */
function scheduleReminderExecution(reminder) {
  const reminderTime = new Date(reminder.scheduledFor);
  const now = new Date();
  const delay = reminderTime.getTime() - now.getTime();

  if (delay > 0) {
    setTimeout(() => {
      sendReminder(reminder);
    }, delay);
  }
}

/**
 * Send reminder notification
 */
function sendReminder(reminder) {
  reminder.status = 'sent';
  reminder.sentAt = new Date().toISOString();

  // Update reminder status
  const reminders = loadReminders();
  const index = reminders.findIndex(r => r.id === reminder.id);
  if (index >= 0) {
    reminders[index] = reminder;
    saveReminders(reminders);
  }

  // Store as notification
  const notifications = loadNotifications();
  notifications.push({
    ...reminder,
    id: `notification-${Date.now()}`
  });
  saveNotifications(notifications);

  console.log('📱 Reminder Sent:', {
    to: reminder.recipient.email,
    booking: reminder.bookingDate
  });

  // Simulate sending
  simulateEmailSending(reminder);
}

/**
 * Add customer to marketing list if opted in
 */
function addToMarketingList(booking) {
  if (!booking.marketingOptIn) return;

  const marketingList = loadMarketingList();
  const existingIndex = marketingList.findIndex(entry => entry.email === booking.customerEmail);

  const marketingEntry = {
    email: booking.customerEmail,
    name: booking.customerName,
    phone: booking.customerPhone,
    address: booking.customerAddress,
    city: booking.customerCity,
    pincode: booking.customerPincode,
    optedIn: true,
    optedInDate: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    source: 'booking',
    preferences: {
      email: true,
      sms: false, // Can be updated later
      promotions: true
    }
  };

  if (existingIndex >= 0) {
    // Update existing entry
    marketingList[existingIndex] = {
      ...marketingList[existingIndex],
      ...marketingEntry,
      lastUpdated: new Date().toISOString()
    };
  } else {
    // Add new entry
    marketingList.push(marketingEntry);
  }

  saveMarketingList(marketingList);

  console.log('📬 Added to Marketing List:', booking.customerEmail);
}

/**
 * Generate confirmation email message
 */
function generateConfirmationMessage(booking) {
  return `
Dear ${booking.customerName},

Thank you for your reservation at Spice & Smile!

RESERVATION DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Confirmation Code: ${booking.confirmationCode}
Date: ${formatDateForEmail(booking.date)}
Time: ${booking.time}
Table: Table ${booking.tableId} (${getTableCapacity(booking.tableId)} seats)
Guests: ${booking.guests}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CONTACT INFORMATION:
Name: ${booking.customerName}
Email: ${booking.customerEmail}
Phone: ${booking.customerPhone}
Address: ${booking.customerAddress}, ${booking.customerCity} - ${booking.customerPincode}

${booking.specialRequests ? `SPECIAL REQUESTS:\n${booking.specialRequests}\n\n` : ''}
We look forward to serving you authentic South Indian delights!

You will receive a reminder 24 hours before your reservation.

Best regards,
Spice & Smile Restaurant
  `.trim();
}

/**
 * Generate reminder email message
 */
function generateReminderMessage(booking) {
  return `
Dear ${booking.customerName},

This is a friendly reminder about your upcoming reservation at Spice & Smile!

RESERVATION REMINDER:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Confirmation Code: ${booking.confirmationCode}
Date: ${formatDateForEmail(booking.date)}
Time: ${booking.time}
Table: Table ${booking.tableId}
Guests: ${booking.guests}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

We're excited to welcome you tomorrow!

If you need to modify or cancel your reservation, please contact us.

Best regards,
Spice & Smile Restaurant
  `.trim();
}

/**
 * Simulate email sending (for development)
 * In production, replace with actual email service (SendGrid, AWS SES, etc.)
 */
function simulateEmailSending(notification) {
  // In production, this would be:
  // await emailService.send({
  //   to: notification.recipient.email,
  //   subject: notification.content.subject,
  //   html: formatEmailHTML(notification.content.message)
  // });
  
  console.log('📧 Email would be sent:', {
    to: notification.recipient.email,
    subject: notification.content.subject
  });
}

/**
 * Format date for email
 */
function formatDateForEmail(dateString) {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Get table capacity
 */
function getTableCapacity(tableId) {
  const TABLE_CONFIG = {
    1: 2, 2: 2, 3: 2, 4: 2, 5: 2,
    6: 4, 7: 4, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4,
    13: 6, 14: 6, 15: 6, 16: 6, 17: 6, 18: 6,
    19: 8, 20: 8
  };
  return TABLE_CONFIG[tableId] || 4;
}

// Storage functions
function loadNotifications() {
  const stored = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveNotifications(notifications) {
  localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
}

function loadReminders() {
  const stored = localStorage.getItem(REMINDER_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveReminders(reminders) {
  localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(reminders));
}

function loadMarketingList() {
  const stored = localStorage.getItem(MARKETING_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveMarketingList(list) {
  localStorage.setItem(MARKETING_STORAGE_KEY, JSON.stringify(list));
}

// Check and process scheduled reminders on page load
function processScheduledReminders() {
  const reminders = loadReminders();
  const now = new Date();

  reminders.forEach(reminder => {
    if (reminder.status === 'scheduled') {
      const reminderTime = new Date(reminder.scheduledFor);
      if (reminderTime <= now) {
        sendReminder(reminder);
      } else {
        scheduleReminderExecution(reminder);
      }
    }
  });
}

// Initialize reminder processing
if (typeof window !== 'undefined') {
  window.addEventListener('load', processScheduledReminders);
}

