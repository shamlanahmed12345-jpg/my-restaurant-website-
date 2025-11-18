// Booking System for Spice & Smile Restaurant

const BOOKING_STORAGE_KEY = "spice-smile-bookings";
const TABLE_STORAGE_KEY = "spice-smile-tables";

// Table configuration
const TABLE_CONFIG = {
  totalTables: 20,
  capacity: {
    1: 2,   // Tables 1-5: 2 seats
    2: 2,
    3: 2,
    4: 2,
    5: 2,
    6: 4,   // Tables 6-12: 4 seats
    7: 4,
    8: 4,
    9: 4,
    10: 4,
    11: 4,
    12: 4,
    13: 6,  // Tables 13-18: 6 seats
    14: 6,
    15: 6,
    16: 6,
    17: 6,
    18: 6,
    19: 8,  // Tables 19-20: 8 seats
    20: 8
  },
  timeSlots: [
    "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
    "14:00", "14:30", "18:00", "18:30", "19:00", "19:30",
    "20:00", "20:30", "21:00", "21:30", "22:00"
  ]
};

// Initialize booking system
const bookingElements = {
  bookNowBtn: document.getElementById("bookNowBtn"),
  bookingModal: document.getElementById("bookingModal"),
  closeBookingModal: document.getElementById("closeBookingModal"),
  bookingForm: document.getElementById("bookingForm"),
  bookingDate: document.getElementById("bookingDate"),
  bookingTime: document.getElementById("bookingTime"),
  bookingGuests: document.getElementById("bookingGuests"),
  customerName: document.getElementById("customerName"),
  customerEmail: document.getElementById("customerEmail"),
  customerPhone: document.getElementById("customerPhone"),
  customerAddress: document.getElementById("customerAddress"),
  customerCity: document.getElementById("customerCity"),
  customerPincode: document.getElementById("customerPincode"),
  specialRequests: document.getElementById("specialRequests"),
  marketingOptIn: document.getElementById("marketingOptIn"),
  confirmBookingBtn: document.getElementById("confirmBookingBtn"),
  cancelBookingBtn: document.getElementById("cancelBookingBtn"),
  tableAvailability: document.getElementById("tableAvailability"),
  selectedTableInfo: document.getElementById("selectedTableInfo"),
  reservationConfirmation: document.getElementById("reservationConfirmation"),
  bookingConfirmationModal: document.getElementById("bookingConfirmationModal"),
  closeConfirmationBtn: document.getElementById("closeConfirmationBtn"),
  confirmationDetails: document.getElementById("confirmationDetails"),
  confirmationDetailsInline: document.getElementById("confirmationDetailsInline"),
  bookAnotherBtn: document.getElementById("bookAnotherBtn")
};

// Check if we're on the booking page
const isBookingPage = window.location.pathname.includes('booking.html') || window.location.pathname.endsWith('booking.html');

let selectedTable = null;
let selectedDate = null;
let selectedTime = null;

// Initialize booking system
function initBooking() {
  // Only initialize if required elements exist
  if (!bookingElements.bookingForm || !bookingElements.bookingDate) {
    return;
  }
  
  setMinDate();
  populateTimeSlots();
  attachBookingEventListeners();
  
  // Only update table availability if on booking page or modal exists
  if (isBookingPage || bookingElements.tableAvailability) {
    updateTableAvailability();
  }
}

// Set minimum date to today
function setMinDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  bookingElements.bookingDate.min = `${year}-${month}-${day}`;
  bookingElements.bookingDate.value = `${year}-${month}-${day}`;
  selectedDate = `${year}-${month}-${day}`;
}

// Populate time slots
function populateTimeSlots() {
  bookingElements.bookingTime.innerHTML = '<option value="">Choose a time</option>';
  TABLE_CONFIG.timeSlots.forEach(time => {
    const option = document.createElement('option');
    option.value = time;
    option.textContent = time;
    bookingElements.bookingTime.appendChild(option);
  });
}

// Attach event listeners
function attachBookingEventListeners() {
  // Open booking modal (only if on main page)
  if (bookingElements.bookNowBtn && !isBookingPage) {
    bookingElements.bookNowBtn.addEventListener('click', () => {
      if (bookingElements.bookingModal) {
        bookingElements.bookingModal.classList.remove('hidden');
        updateTableAvailability();
      }
    });
  }

  // Close booking modal (only if modal exists)
  if (bookingElements.closeBookingModal) {
    bookingElements.closeBookingModal.addEventListener('click', closeBookingModal);
  }
  if (bookingElements.cancelBookingBtn) {
    bookingElements.cancelBookingBtn.addEventListener('click', closeBookingModal);
  }
  if (bookingElements.bookingModal) {
    bookingElements.bookingModal.addEventListener('click', (e) => {
      if (e.target === bookingElements.bookingModal) {
        closeBookingModal();
      }
    });
  }

  // Date change
  bookingElements.bookingDate.addEventListener('change', (e) => {
    selectedDate = e.target.value;
    selectedTable = null;
    selectedTime = null;
    bookingElements.bookingTime.value = '';
    updateTableAvailability();
    updateSelectedTableInfo();
  });

  // Time change
  bookingElements.bookingTime.addEventListener('change', (e) => {
    selectedTime = e.target.value;
    selectedTable = null;
    updateTableAvailability();
    updateSelectedTableInfo();
  });

  // Guests change
  bookingElements.bookingGuests.addEventListener('change', () => {
    selectedTable = null;
    updateTableAvailability();
    updateSelectedTableInfo();
  });

  // Form submission
  bookingElements.bookingForm.addEventListener('submit', handleBookingSubmit);

  // Close confirmation modal
  if (bookingElements.closeConfirmationBtn) {
    bookingElements.closeConfirmationBtn.addEventListener('click', () => {
      bookingElements.bookingConfirmationModal.classList.add('hidden');
      if (isBookingPage) {
        // Redirect to main page after closing confirmation
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 500);
      }
    });
  }

  if (bookingElements.bookingConfirmationModal) {
    bookingElements.bookingConfirmationModal.addEventListener('click', (e) => {
      if (e.target === bookingElements.bookingConfirmationModal) {
        bookingElements.bookingConfirmationModal.classList.add('hidden');
        if (isBookingPage) {
          setTimeout(() => {
            window.location.href = 'index.html';
          }, 500);
        }
      }
    });
  }

  // Book Another button
  if (bookingElements.bookAnotherBtn) {
    bookingElements.bookAnotherBtn.addEventListener('click', handleBookAnother);
  }
}

// Close booking modal
function closeBookingModal() {
  if (bookingElements.bookingModal) {
    bookingElements.bookingModal.classList.add('hidden');
  }
  if (isBookingPage) {
    // On booking page, redirect to main page
    window.location.href = 'index.html';
  } else {
    resetBookingForm();
  }
}

// Reset booking form
function resetBookingForm() {
  bookingElements.bookingForm.reset();
  setMinDate();
  populateTimeSlots();
  selectedTable = null;
  selectedTime = null;
  updateSelectedTableInfo();
}

// Update table availability display
function updateTableAvailability() {
  if (!selectedDate || !selectedTime) {
    bookingElements.tableAvailability.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--muted-dark);">Please select a date and time to view available tables</p>';
    return;
  }

  const bookings = loadBookings();
  const selectedDateTime = `${selectedDate} ${selectedTime}`;
  const guests = parseInt(bookingElements.bookingGuests.value) || 0;

  // Filter bookings for the selected date and time
  const conflictingBookings = bookings.filter(booking => {
    const bookingDateTime = `${booking.date} ${booking.time}`;
    return bookingDateTime === selectedDateTime && booking.status !== 'cancelled';
  });

  const occupiedTableIds = new Set(conflictingBookings.map(b => b.tableId));

  bookingElements.tableAvailability.innerHTML = '';

  for (let i = 1; i <= TABLE_CONFIG.totalTables; i++) {
    const tableItem = document.createElement('div');
    tableItem.className = 'table-item';
    tableItem.dataset.tableId = i;
    tableItem.dataset.capacity = TABLE_CONFIG.capacity[i];

    const isOccupied = occupiedTableIds.has(i);
    const capacity = TABLE_CONFIG.capacity[i];
    const isSuitable = guests === 0 || (guests <= capacity && guests >= Math.ceil(capacity * 0.5));

    if (isOccupied) {
      tableItem.classList.add('occupied');
      tableItem.title = `Table ${i} - Occupied (Capacity: ${capacity})`;
    } else if (isSuitable) {
      tableItem.classList.add('available');
      tableItem.title = `Table ${i} - Available (Capacity: ${capacity})`;
      tableItem.addEventListener('click', () => selectTable(i));
    } else {
      tableItem.classList.add('occupied');
      tableItem.title = `Table ${i} - Not suitable for ${guests} guests (Capacity: ${capacity})`;
    }

    const tableNumber = document.createElement('div');
    tableNumber.className = 'table-number';
    tableNumber.textContent = i;

    const tableCapacity = document.createElement('div');
    tableCapacity.className = 'table-capacity';
    tableCapacity.textContent = `${capacity} seats`;

    tableItem.appendChild(tableNumber);
    tableItem.appendChild(tableCapacity);
    bookingElements.tableAvailability.appendChild(tableItem);
  }

  // Highlight selected table
  if (selectedTable) {
    const selectedTableElement = bookingElements.tableAvailability.querySelector(`[data-table-id="${selectedTable}"]`);
    if (selectedTableElement) {
      selectedTableElement.classList.add('selected');
    }
  }
}

// Select table
function selectTable(tableId) {
  if (selectedTable === tableId) {
    selectedTable = null;
  } else {
    selectedTable = tableId;
  }
  updateTableAvailability();
  updateSelectedTableInfo();
}

// Update selected table info
function updateSelectedTableInfo() {
  if (selectedTable && selectedDate && selectedTime) {
    const capacity = TABLE_CONFIG.capacity[selectedTable];
    bookingElements.selectedTableInfo.classList.remove('hidden');
    bookingElements.selectedTableInfo.innerHTML = `
      <p><strong>Selected:</strong> Table ${selectedTable} (${capacity} seats)</p>
      <p><strong>Date:</strong> ${formatDate(selectedDate)}</p>
      <p><strong>Time:</strong> ${selectedTime}</p>
    `;
  } else {
    bookingElements.selectedTableInfo.classList.add('hidden');
  }
}

// Format date for display
function formatDate(dateString) {
  const date = new Date(dateString + 'T00:00:00');
  return date.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

// Handle booking submission
function handleBookingSubmit(e) {
  e.preventDefault();

  if (!selectedTable || !selectedDate || !selectedTime) {
    alert('Please select a table, date, and time for your reservation.');
    return;
  }

  const guests = parseInt(bookingElements.bookingGuests.value);
  const capacity = TABLE_CONFIG.capacity[selectedTable];

  if (guests > capacity) {
    alert(`Table ${selectedTable} can only accommodate ${capacity} guests. Please select a larger table.`);
    return;
  }

  const booking = {
    id: createBookingId(),
    tableId: selectedTable,
    date: selectedDate,
    time: selectedTime,
    guests: guests,
    customerName: bookingElements.customerName.value.trim(),
    customerEmail: bookingElements.customerEmail.value.trim(),
    customerPhone: bookingElements.customerPhone.value.trim(),
    customerAddress: bookingElements.customerAddress.value.trim(),
    customerCity: bookingElements.customerCity.value.trim(),
    customerPincode: bookingElements.customerPincode.value.trim(),
    specialRequests: bookingElements.specialRequests.value.trim(),
    marketingOptIn: bookingElements.marketingOptIn.checked,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    confirmationCode: generateConfirmationCode()
  };

  // Save booking
  const bookings = loadBookings();
  bookings.push(booking);
  saveBookings(bookings);

  // Send automated confirmation
  if (typeof sendBookingConfirmation === 'function') {
    sendBookingConfirmation(booking);
  } else {
    // Fallback to original function
    sendBookingConfirmationFallback(booking);
  }

  // Schedule reminder
  if (typeof scheduleReminder === 'function') {
    scheduleReminder(booking);
  } else {
    scheduleReminderFallback(booking);
  }

  // Add to marketing list if opted in
  if (typeof addToMarketingList === 'function') {
    addToMarketingList(booking);
  } else {
    addToMarketingListFallback(booking);
  }

  // Show confirmation
  showBookingConfirmation(booking);

  // Reset form
  if (isBookingPage) {
    // On booking page, show confirmation inline and scroll to it
    showInlineConfirmation(booking);
    setTimeout(() => {
      if (bookingElements.reservationConfirmation) {
        bookingElements.reservationConfirmation.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' 
        });
      }
    }, 100);
  } else {
    closeBookingModal();
  }
}

// Create booking ID
function createBookingId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `booking-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// Generate confirmation code
function generateConfirmationCode() {
  return `SS${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

// Load bookings from storage
function loadBookings() {
  const stored = localStorage.getItem(BOOKING_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

// Save bookings to storage
function saveBookings(bookings) {
  localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings));
}

// Fallback functions (used if booking-notifications.js is not loaded)
function sendBookingConfirmationFallback(booking) {
  console.log('Sending confirmation email to:', booking.customerEmail);
  console.log('Booking confirmation:', {
    code: booking.confirmationCode,
    date: booking.date,
    time: booking.time,
    table: booking.tableId
  });
}

function scheduleReminderFallback(booking) {
  const bookingDateTime = new Date(`${booking.date}T${booking.time}:00`);
  const reminderTime = new Date(bookingDateTime.getTime() - 24 * 60 * 60 * 1000);
  const now = new Date();

  if (reminderTime > now) {
    const reminders = JSON.parse(localStorage.getItem('spice-smile-reminders') || '[]');
    reminders.push({
      bookingId: booking.id,
      customerEmail: booking.customerEmail,
      customerPhone: booking.customerPhone,
      reminderTime: reminderTime.toISOString(),
      bookingDate: booking.date,
      bookingTime: booking.time
    });
    localStorage.setItem('spice-smile-reminders', JSON.stringify(reminders));
  }
}

function addToMarketingListFallback(booking) {
  if (!booking.marketingOptIn) return;
  
  const marketingList = JSON.parse(localStorage.getItem('spice-smile-marketing') || '[]');
  const existingIndex = marketingList.findIndex(entry => entry.email === booking.customerEmail);
  
  if (existingIndex >= 0) {
    marketingList[existingIndex] = {
      email: booking.customerEmail,
      name: booking.customerName,
      phone: booking.customerPhone,
      optedIn: true,
      lastUpdated: new Date().toISOString()
    };
  } else {
    marketingList.push({
      email: booking.customerEmail,
      name: booking.customerName,
      phone: booking.customerPhone,
      optedIn: true,
      optedInDate: new Date().toISOString()
    });
  }
  
  localStorage.setItem('spice-smile-marketing', JSON.stringify(marketingList));
}

// Show booking confirmation (for modal)
function showBookingConfirmation(booking) {
  if (bookingElements.confirmationDetails && bookingElements.bookingConfirmationModal) {
    bookingElements.confirmationDetails.innerHTML = `
      <p><strong>Confirmation Code:</strong> ${booking.confirmationCode}</p>
      <p><strong>Name:</strong> ${booking.customerName}</p>
      <p><strong>Email:</strong> ${booking.customerEmail}</p>
      <p><strong>Phone:</strong> ${booking.customerPhone}</p>
      <p><strong>Address:</strong> ${booking.customerAddress}</p>
      <p><strong>City:</strong> ${booking.customerCity}</p>
      <p><strong>Pincode:</strong> ${booking.customerPincode}</p>
      <p><strong>Date:</strong> ${formatDate(booking.date)}</p>
      <p><strong>Time:</strong> ${booking.time}</p>
      <p><strong>Table:</strong> Table ${booking.tableId} (${TABLE_CONFIG.capacity[booking.tableId]} seats)</p>
      <p><strong>Guests:</strong> ${booking.guests}</p>
      ${booking.specialRequests ? `<p><strong>Special Requests:</strong> ${booking.specialRequests}</p>` : ''}
      <p style="margin-top: 16px; padding-top: 16px; border-top: 1px solid rgba(16, 185, 129, 0.3);">
        <strong>📧</strong> A confirmation email has been sent to ${booking.customerEmail}
      </p>
      <p>
        <strong>📱</strong> You will receive a reminder 24 hours before your reservation
      </p>
    `;
    
    bookingElements.bookingConfirmationModal.classList.remove('hidden');
  }
}

// Show inline confirmation (for booking page)
function showInlineConfirmation(booking) {
  if (!bookingElements.reservationConfirmation || !bookingElements.confirmationDetailsInline) return;
  
  // Hide selected table info
  if (bookingElements.selectedTableInfo) {
    bookingElements.selectedTableInfo.classList.add('hidden');
  }
  
  // Hide table availability
  if (bookingElements.tableAvailability) {
    bookingElements.tableAvailability.style.display = 'none';
  }
  
  // Show and populate confirmation
  bookingElements.confirmationDetailsInline.innerHTML = `
    <div class="confirmation-info-grid">
      <div class="confirmation-info-item">
        <span class="info-label">Confirmation Code</span>
        <span class="info-value highlight">${booking.confirmationCode}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Name</span>
        <span class="info-value">${booking.customerName}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Email</span>
        <span class="info-value">${booking.customerEmail}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Phone</span>
        <span class="info-value">${booking.customerPhone}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Address</span>
        <span class="info-value">${booking.customerAddress}, ${booking.customerCity} - ${booking.customerPincode}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Date</span>
        <span class="info-value">${formatDate(booking.date)}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Time</span>
        <span class="info-value">${booking.time}</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Table</span>
        <span class="info-value">Table ${booking.tableId} (${TABLE_CONFIG.capacity[booking.tableId]} seats)</span>
      </div>
      <div class="confirmation-info-item">
        <span class="info-label">Guests</span>
        <span class="info-value">${booking.guests}</span>
      </div>
      ${booking.specialRequests ? `
      <div class="confirmation-info-item full-width">
        <span class="info-label">Special Requests</span>
        <span class="info-value">${booking.specialRequests}</span>
      </div>
      ` : ''}
    </div>
    <div class="confirmation-notifications">
      <p class="notification-item">📧 A confirmation email has been sent to ${booking.customerEmail}</p>
      <p class="notification-item">📱 You will receive a reminder 24 hours before your reservation</p>
    </div>
  `;
  
  bookingElements.reservationConfirmation.classList.remove('hidden');
}

// Handle "Book Another" button click
function handleBookAnother() {
  if (bookingElements.reservationConfirmation) {
    bookingElements.reservationConfirmation.classList.add('hidden');
  }
  if (bookingElements.tableAvailability) {
    bookingElements.tableAvailability.style.display = 'grid';
  }
  if (bookingElements.selectedTableInfo) {
    bookingElements.selectedTableInfo.classList.remove('hidden');
  }
  resetBookingForm();
  selectedTable = null;
  selectedDate = null;
  selectedTime = null;
  updateTableAvailability();
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBooking);
} else {
  initBooking();
}

