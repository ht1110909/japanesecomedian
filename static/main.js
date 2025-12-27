    let events = [];
    let allEvents = []; // Store all events
    let currentDate = new Date();
    let currentView = 'calendar';

    const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月',
      '7月', '8月', '9月', '10月', '11月', '12月'];

    function search() {
      const q = document.getElementById('q').value.trim();
      if (!q) return;

      document.getElementById('status').textContent = 'Searching...';

      fetch('/api/search?q=' + encodeURIComponent(q))
        .then(r => r.json())
        .then(data => {
          allEvents = data;
          filterByPrefecture();
          document.getElementById('status').textContent = `Found ${events.length} events`;

          if (currentView === 'calendar') {
            showCalendar();
          } else {
            showList();
          }
        })
        .catch(err => {
          document.getElementById('status').textContent = 'Error: ' + err.message;
        });
    }

    function setView(view) {
      currentView = view;

      // Update toggle buttons
      document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.classList.remove('active');
      });
      event.target.classList.add('active');

      if (events.length > 0) {
        if (view === 'calendar') {
          showCalendar();
        } else {
          showList();
        }
      }
    }

    function showCalendar() {
      document.getElementById('calendarHeader').classList.add('show');
      document.getElementById('calendarView').classList.add('show');
      document.getElementById('results').classList.remove('show');
      renderCalendar();
    }

    function showList() {
      document.getElementById('calendarHeader').classList.remove('show');
      document.getElementById('calendarView').classList.remove('show');
      document.getElementById('results').classList.add('show');
      renderList();
    }

    function renderList() {
      const results = document.getElementById('results');
      results.innerHTML = events.map(e => `
        <div class="event-item">
          <div class="event-name">${e.name}</div>
          <div class="event-info">
            <div>📅 ${e.date || 'TBA'}</div>
            <div>🕐 ${e.start_time || 'TBA'}</div>
            <div>📍 ${e.venue || 'TBA'}</div>
            ${e.fcfs_sales_start_datetime ? `<div>🎫 FCFS: ${formatDateTime(e.fcfs_sales_start_datetime)}</div>` : ''}
            ${e.reserve_sales_start_datetime ? `<div>🎫 Lottery: ${formatDateTime(e.reserve_sales_start_datetime)}</div>` : ''}
          </div>
        </div>
      `).join('');
    }

    function parseDate(dateStr) {
      if (!dateStr) return null;
      const match = dateStr.match(/(\d{4})\/(\d{2})\/(\d{2})/);
      if (match) {
        return new Date(match[1], match[2] - 1, match[3]);
      }
      return null;
    }

    function getEventsForDate(year, month, day) {
      return events.filter(event => {
        const eventDate = parseDate(event.date);
        if (!eventDate) return false;
        return eventDate.getFullYear() === year &&
               eventDate.getMonth() === month &&
               eventDate.getDate() === day;
      });
    }

    function renderCalendar() {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();

      document.getElementById('monthYear').textContent =
        `${year}年 ${monthNames[month]}`;

      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();

      const calendarDays = document.getElementById('calendarDays');
      calendarDays.innerHTML = '';

      for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.className = 'day empty';
        calendarDays.appendChild(emptyDay);
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const dayEvents = getEventsForDate(year, month, day);
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day' + (dayEvents.length > 0 ? ' has-events' : '');

        // Check if this is today
        const today = new Date();
        if (year === today.getFullYear() &&
            month === today.getMonth() &&
            day === today.getDate()) {
          dayDiv.classList.add('today');
        }

        const dayNumber = document.createElement('div');
        dayNumber.className = 'day-number';
        dayNumber.textContent = day;
        dayDiv.appendChild(dayNumber);

        dayEvents.slice(0, 2).forEach(event => {
          const badge = document.createElement('div');
          badge.className = 'event-badge';
          badge.textContent = event.name;
          badge.onclick = (e) => {
            e.stopPropagation();
            showEventDetails(event);
          };
          dayDiv.appendChild(badge);
        });

        if (dayEvents.length > 2) {
          const more = document.createElement('div');
          more.className = 'more-events';
          more.textContent = `+${dayEvents.length - 2} more`;
          dayDiv.appendChild(more);
        }

        if (dayEvents.length > 0) {
          dayDiv.onclick = () => {
            if (dayEvents.length === 1) {
              showEventDetails(dayEvents[0]);
            } else {
              showDayEvents(dayEvents, day);
            }
          };
        }

        calendarDays.appendChild(dayDiv);
      }
    }

    function showEventDetails(event) {
      const modal = document.getElementById('eventModal');
      const content = document.getElementById('modalContent');

      let html = `
        <div class="modal-header">
          <div class="modal-title">${event.name}</div>
          <button class="close-btn" onclick="closeModal()">×</button>
        </div>

        <div class="event-detail">
          <div class="detail-icon">📅</div>
          <div class="detail-content">
            <div class="detail-value">${event.date || 'Not specified'}</div>
          </div>
        </div>
      `;

      if (event.start_time) {
        html += `
          <div class="event-detail">
            <div class="detail-icon">🕐</div>
            <div class="detail-content">
              <div class="detail-value">${event.start_time}</div>
            </div>
          </div>
        `;
      }

      if (event.venue) {
        html += `
          <div class="event-detail">
            <div class="detail-icon">📍</div>
            <div class="detail-content">
              <div class="detail-value">${event.venue}</div>
            </div>
          </div>
        `;
      }

      if (event.fcfs_sales_start_datetime || event.reserve_sales_start_datetime) {
        html += `<div class="ticket-section">`;
        html += `<div style="font-weight: 600; margin-bottom: 12px; color: #1f2937;">🎫 Ticket Sales</div>`;

        if (event.fcfs_sales_start_datetime) {
          html += `
            <div class="ticket-type">
              <div class="ticket-title">一般発売</div>
              <div class="ticket-info">Sales Start: ${formatDateTime(event.fcfs_sales_start_datetime)}</div>
              ${event.fcfs_sales_status ? `<div class="ticket-info">Status: ${event.fcfs_sales_status}</div>` : ''}
              ${event.fcfs_sales_url ? `<a href="${event.fcfs_sales_url}" target="_blank" class="ticket-link">一般発売 →</a>` : ''}
            </div>
          `;
        }

        if (event.reserve_sales_start_datetime) {
          html += `
            <div class="ticket-type">
              <div class="ticket-title">FANY ID 抽選先行</div>
              <div class="ticket-info">Sales Start: ${formatDateTime(event.reserve_sales_start_datetime)}</div>
              ${event.reserve_sales_status ? `<div class="ticket-info">Status: ${event.reserve_sales_status}</div>` : ''}
              ${event.reserve_sales_url ? `<a href="${event.reserve_sales_url}" target="_blank" class="ticket-link">抽選先行 →</a>` : ''}
            </div>
          `;
        }

        html += `</div>`;
      }

      html += `
        <div style="font-size: 12px; color: #9ca3af; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
          Event ID: ${event.event_id} | Performance ID: ${event.id}
        </div>
      `;

      content.innerHTML = html;
      modal.classList.add('active');
    }

    function showDayEvents(dayEvents, day) {
      const modal = document.getElementById('eventModal');
      const content = document.getElementById('modalContent');

      let html = `
        <div class="modal-header">
          <div class="modal-title">Events on ${monthNames[currentDate.getMonth()]} ${day}</div>
          <button class="close-btn" onclick="closeModal()">×</button>
        </div>
      `;

      dayEvents.forEach(event => {
        html += `
          <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin-bottom: 12px; cursor: pointer;"
               onclick='showEventDetails(${JSON.stringify(event)})'>
            <div style="font-weight: 600; color: #1f2937; margin-bottom: 4px;">${event.name}</div>
            <div style="font-size: 14px; color: #6b7280;">${event.start_time || ''} ${event.venue ? '• ' + event.venue : ''}</div>
          </div>
        `;
      });

      content.innerHTML = html;
      modal.classList.add('active');
    }

    function formatDateTime(isoString) {
      if (!isoString) return 'Not specified';
      const date = new Date(isoString);
      return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    }

    function closeModal() {
      document.getElementById('eventModal').classList.remove('active');
    }

    function changeMonth(delta) {
      if (delta === 0) {
        currentDate = new Date();
      } else {
        currentDate.setMonth(currentDate.getMonth() + delta);
      }
      renderCalendar();
    }

    function filterByPrefecture() {
        const checkboxes = document.querySelectorAll('.prefecture-checkboxes input[type="checkbox"]:checked');
        const selectedPrefectures = Array.from(checkboxes).map(cb => cb.value); // ← Keep as STRING

        if (selectedPrefectures.length === 0) {
            events = allEvents;
        } else {
            events = allEvents.filter(event =>
                selectedPrefectures.includes(String(event.prefecture_id)) // ← Convert to string for comparison
            );
        }
        if (allEvents.length > 0) {
            document.getElementById('status').textContent =
            `Showing ${events.length} of ${allEvents.length} events`;

            if (currentView === 'calendar') {
            renderCalendar();
            } else {
            renderList();
            }
        }
    }

    document.getElementById('eventModal').addEventListener('click', (e) => {
      if (e.target.id === 'eventModal') {
        closeModal();
      }
    });

    document.getElementById('q').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        search();
      }
    });
