import mongoose from 'mongoose';

// One document (key: 'main') with business settings the admin can edit.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    companyProfile: {
      name: { type: String, default: 'D2Cabs' },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
      address: { type: String, default: '' },
    },
    // Customers must book at least this many hours before pickup time.
    minAdvanceHours: { type: Number, default: 1, min: 0, max: 168 },
    // Configurable fare & advance payment rules (edited from Admin Settings).
    pricingRules: {
      gstPercent: { type: Number, default: 5, min: 0, max: 28 },
      roundTripMinBillableKm: { type: Number, default: 250, min: 50, max: 1000 },
      roundTripDriverAllowancePerDay: { type: Number, default: 300, min: 0, max: 5000 },
      originalPriceMarkupPercent: { type: Number, default: 22, min: 0, max: 100 },
    },
    advancePercent: { type: Number, default: 25, min: 10, max: 100 },
  },
  { timestamps: true }
);

const SETTINGS_CACHE_TTL_MS = 60 * 1000;
let cachedSettings = null;
let cachedSettingsAt = 0;

settingSchema.statics.clearCache = function () {
  cachedSettings = null;
  cachedSettingsAt = 0;
};

settingSchema.statics.getMain = async function () {
  if (cachedSettings && Date.now() - cachedSettingsAt < SETTINGS_CACHE_TTL_MS) {
    return cachedSettings;
  }
  const doc = await this.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { new: true, upsert: true });
  cachedSettings = doc;
  cachedSettingsAt = Date.now();
  return doc;
};

export default mongoose.model('Setting', settingSchema);
