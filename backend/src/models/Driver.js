import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 1 },
    method: { type: String, trim: true, default: 'bank' },
    note: { type: String, trim: true, maxlength: 200, default: '' },
    paidAt: { type: Date, default: Date.now },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: true }
);

// Drivers never log in. Only the admin creates them and assigns them to bookings.
const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true },
    licenseNumber: { type: String, trim: true, uppercase: true, default: '' },
    licenseExpiry: { type: Date, default: null },
    rcExpiry: { type: Date, default: null },
    insuranceExpiry: { type: Date, default: null },
    permitExpiry: { type: Date, default: null },
    cabId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cab' },
    vehicleName: { type: String, trim: true, default: '' }, // e.g. Maruti Suzuki Dzire
    vehicleNumber: { type: String, trim: true, uppercase: true, default: '' }, // e.g. MP09 AB 1234
    commissionPercent: { type: Number, min: 0, max: 100, default: 80 },
    payouts: { type: [payoutSchema], default: [] },
    status: { type: String, enum: ['AVAILABLE', 'ON_TRIP', 'OFF_DUTY'], default: 'AVAILABLE' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Driver', driverSchema);
