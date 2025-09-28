const express = require('express');
const app = express();
const PORT = 3000;

// Middleware to parse JSON. Not strictly needed for these endpoints but good practice.
app.use(express.json());

// --- In-Memory Data Store ---
const TOTAL_SEATS = 10;
const LOCK_TIMEOUT = 60 * 1000; // 60 seconds in milliseconds
const seats = {};

// Initialize all seats as 'available'
for (let i = 1; i <= TOTAL_SEATS; i++) {
    seats[i] = { status: 'available', lockTimer: null };
}

// --- API Endpoints ---

/**
 * @route   GET /seats
 * @desc    Get the status of all seats
 */
app.get('/seats', (req, res) => {
    // To make the response cleaner, we'll send only the status of each seat.
    const seatStatus = {};
    for (const id in seats) {
        seatStatus[id] = { status: seats[id].status };
    }
    res.json(seatStatus);
});

/**
 * @route   POST /lock/:id
 * @desc    Temporarily lock a seat
 */
app.get('/lock/:id', (req, res) => {
    const { id } = req.params;
    const seat = seats[id];

    if (!seat) {
        return res.status(404).json({ message: `Seat ${id} not found` });
    }

    if (seat.status === 'booked') {
        return res.status(400).json({ message: `Seat ${id} is already booked` });
    }

    if (seat.status === 'locked') {
        return res.status(400).json({ message: `Seat ${id} is currently locked` });
    }

    // Lock the seat
    seat.status = 'locked';

    // Set a timer to automatically unlock the seat after the timeout
    seat.lockTimer = setTimeout(() => {
        // Only unlock if it's still locked (i.e., not confirmed)
        if (seat.status === 'locked') {
            seat.status = 'available';
            seat.lockTimer = null;
            console.log(`Seat ${id} lock expired and is now available.`);
        }
    }, LOCK_TIMEOUT);

    res.status(200).json({ message: `Seat ${id} locked successfully. Confirm within 1 minute.` });
});


/**
 * @route   POST /confirm/:id
 * @desc    Confirm the booking of a locked seat
 */
app.get('/confirm/:id', (req, res) => {
    const { id } = req.params;
    const seat = seats[id];

    if (!seat) {
        return res.status(404).json({ message: `Seat ${id} not found` });
    }

    // Only allow confirmation if the seat is currently locked
    if (seat.status !== 'locked') {
        return res.status(400).json({ message: 'Seat is not locked and cannot be booked' });
    }

    // Confirm the booking
    seat.status = 'booked';
    
    // IMPORTANT: Clear the automatic unlock timer
    if (seat.lockTimer) {
        clearTimeout(seat.lockTimer);
        seat.lockTimer = null;
    }

    res.status(200).json({ message: `Seat ${id} booked successfully!` });
});


// --- Start Server ---
app.listen(PORT, () => {
    console.log(`Booking server is running on http://localhost:${PORT}`);
});