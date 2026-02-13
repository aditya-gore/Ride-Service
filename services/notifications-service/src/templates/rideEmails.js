/**
 * Email content for rider and driver per notification type.
 * formatLocation({ lat, lng }) => "12.34, 56.78" for display.
 */

function formatLocation(loc) {
  if (!loc || loc.lat == null || loc.lng == null) return '—';
  return `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`;
}

function formatDistance(meters) {
  if (meters == null) return '—';
  return `${(meters / 1000).toFixed(2)} km`;
}

function formatDuration(seconds) {
  if (seconds == null) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

function formatFare(amount) {
  if (amount == null) return '—';
  return `$${Number(amount).toFixed(2)}`;
}

const baseStyles = `
  font-family: sans-serif;
  max-width: 560px;
  margin: 0 auto;
  padding: 24px;
  color: #333;
  line-height: 1.5;
`;
const boxStyle = 'background: #f5f5f5; padding: 12px 16px; border-radius: 8px; margin: 12px 0;';
const labelStyle = 'color: #666; font-size: 12px; text-transform: uppercase; margin-bottom: 4px;';

// ---- ride_matched ----

function rideMatchedRider(payload) {
  const pickup = formatLocation(payload.pickup);
  const dropoff = formatLocation(payload.dropoff);
  const fare = formatFare(payload.fareAmount);
  const distance = formatDistance(payload.distanceMeters);
  const duration = formatDuration(payload.durationSeconds);
  const vehicle = payload.vehicleTypeName || 'Ride';
  const rideId = payload.rideId || '';

  return {
    subject: `Driver assigned – Ride ${rideId.slice(-6)}`,
    html: `
      <div style="${baseStyles}">
        <h2 style="margin-top:0;">A driver has been assigned to your ride</h2>
        <p>Your <strong>${vehicle}</strong> is on the way. Here are your trip details:</p>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Pickup</div>
          <div>${pickup}</div>
        </div>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Dropoff</div>
          <div>${dropoff}</div>
        </div>
        <p><strong>Estimated fare:</strong> ${fare} &nbsp;|&nbsp; <strong>Distance:</strong> ${distance} &nbsp;|&nbsp; <strong>Duration:</strong> ~${duration}</p>
        <p>Please accept the ride in the app when your driver confirms. Thank you for riding with us.</p>
      </div>
    `,
  };
}

function rideMatchedDriver(payload) {
  const pickup = formatLocation(payload.pickup);
  const dropoff = formatLocation(payload.dropoff);
  const fare = formatFare(payload.fareAmount);
  const distance = formatDistance(payload.distanceMeters);
  const duration = formatDuration(payload.durationSeconds);
  const vehicle = payload.vehicleTypeName || 'Ride';
  const rideId = payload.rideId || '';

  return {
    subject: `New ride assigned – ${rideId.slice(-6)}`,
    html: `
      <div style="${baseStyles}">
        <h2 style="margin-top:0;">You have been assigned a new ride</h2>
        <p><strong>${vehicle}</strong> – Please accept in the app and head to the pickup location.</p>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Pickup</div>
          <div>${pickup}</div>
        </div>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Dropoff</div>
          <div>${dropoff}</div>
        </div>
        <p><strong>Estimated fare:</strong> ${fare} &nbsp;|&nbsp; <strong>Distance:</strong> ${distance} &nbsp;|&nbsp; <strong>Duration:</strong> ~${duration}</p>
        <p>Accept the ride in the app to confirm.</p>
      </div>
    `,
  };
}

// ---- ride_accepted ----

function rideAcceptedRider(payload) {
  const pickup = formatLocation(payload.pickup);
  const dropoff = formatLocation(payload.dropoff);
  const vehicle = payload.vehicleTypeName || 'Ride';
  const rideId = payload.rideId || '';

  return {
    subject: `Driver accepted – Ride ${rideId.slice(-6)}`,
    html: `
      <div style="${baseStyles}">
        <h2 style="margin-top:0;">Your driver has accepted the ride</h2>
        <p>Your <strong>${vehicle}</strong> is confirmed. Your driver is on the way to the pickup location.</p>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Pickup</div>
          <div>${pickup}</div>
        </div>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Dropoff</div>
          <div>${dropoff}</div>
        </div>
        <p>You can track the ride in the app. Thank you for choosing us.</p>
      </div>
    `,
  };
}

function rideAcceptedDriver(payload) {
  const pickup = formatLocation(payload.pickup);
  const dropoff = formatLocation(payload.dropoff);
  const rideId = payload.rideId || '';

  return {
    subject: `Ride accepted – ${rideId.slice(-6)}`,
    html: `
      <div style="${baseStyles}">
        <h2 style="margin-top:0;">Ride accepted</h2>
        <p>You have accepted this ride. Please head to the pickup location and start the ride when the rider is on board.</p>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Pickup</div>
          <div>${pickup}</div>
        </div>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Dropoff</div>
          <div>${dropoff}</div>
        </div>
        <p>Start the ride in the app when you're ready.</p>
      </div>
    `,
  };
}

// ---- ride_completed ----

function rideCompletedRider(payload) {
  const pickup = formatLocation(payload.pickup);
  const dropoff = formatLocation(payload.dropoff);
  const fare = formatFare(payload.fareAmount);
  const distance = formatDistance(payload.distanceMeters);
  const duration = formatDuration(payload.durationSeconds);
  const vehicle = payload.vehicleTypeName || 'Ride';
  const rideId = payload.rideId || '';

  return {
    subject: `Ride complete – Receipt for ${rideId.slice(-6)}`,
    html: `
      <div style="${baseStyles}">
        <h2 style="margin-top:0;">Your ride is complete</h2>
        <p>Thank you for riding with us. Here is your trip summary and receipt.</p>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Pickup</div>
          <div>${pickup}</div>
        </div>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Dropoff</div>
          <div>${dropoff}</div>
        </div>
        <p><strong>Vehicle:</strong> ${vehicle} &nbsp;|&nbsp; <strong>Distance:</strong> ${distance} &nbsp;|&nbsp; <strong>Duration:</strong> ${duration}</p>
        <p style="font-size: 18px;"><strong>Total fare: ${fare}</strong></p>
        <p>Payment has been recorded. We hope to see you again soon.</p>
      </div>
    `,
  };
}

function rideCompletedDriver(payload) {
  const pickup = formatLocation(payload.pickup);
  const dropoff = formatLocation(payload.dropoff);
  const fare = formatFare(payload.fareAmount);
  const distance = formatDistance(payload.distanceMeters);
  const duration = formatDuration(payload.durationSeconds);
  const rideId = payload.rideId || '';

  return {
    subject: `Ride completed – ${rideId.slice(-6)}`,
    html: `
      <div style="${baseStyles}">
        <h2 style="margin-top:0;">Ride completed</h2>
        <p>This ride has been completed. Trip summary:</p>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Pickup</div>
          <div>${pickup}</div>
        </div>
        <div style="${boxStyle}">
          <div style="${labelStyle}">Dropoff</div>
          <div>${dropoff}</div>
        </div>
        <p><strong>Distance:</strong> ${distance} &nbsp;|&nbsp; <strong>Duration:</strong> ${duration}</p>
        <p><strong>Fare earned: ${fare}</strong></p>
        <p>Thank you for driving with us.</p>
      </div>
    `,
  };
}

const templates = {
  ride_matched: { rider: rideMatchedRider, driver: rideMatchedDriver },
  ride_accepted: { rider: rideAcceptedRider, driver: rideAcceptedDriver },
  ride_completed: { rider: rideCompletedRider, driver: rideCompletedDriver },
};

function getEmailContent(type, role, payload) {
  const t = templates[type];
  if (!t || !t[role]) return null;
  return t[role](payload);
}

module.exports = { getEmailContent };
