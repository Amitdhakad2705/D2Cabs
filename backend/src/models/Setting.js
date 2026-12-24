import mongoose from 'mongoose';
import { ADDONS } from '../config/pricing.js';

const DEFAULT_ADDONS = Object.entries(ADDONS).map(([key, item]) => ({
  key,
  label: item.label,
  price: item.price,
  active: true,
}));

const addonItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, lowercase: true },
    label: { type: String, required: true, trim: true, maxlength: 60 },
    price: { type: Number, required: true, min: 0, max: 100000 },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

// One document (key: 'main') with business settings the admin can edit.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    companyProfile: {
      name: { type: String, default: 'D2Cabs' },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
      address: { type: String, default: '' },
      gstin: { type: String, default: '' },
      invoicePrefix: { type: String, default: 'D2C-INV-' },
      invoiceFooter: { type: String, default: 'Thank you for riding with D2Cabs.' },
      social: {
        facebook: { type: String, default: '' },
        instagram: { type: String, default: '' },
        x: { type: String, default: '' },
        linkedin: { type: String, default: '' },
      },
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
    addons: { type: [addonItemSchema], default: () => DEFAULT_ADDONS },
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

settingSchema.statics.getAddonsList = function (settingsDoc) {
  const list = Array.isArray(settingsDoc?.addons) && settingsDoc.addons.length ? settingsDoc.addons : DEFAULT_ADDONS;
  return list.map((a) => ({
    key: a.key,
    label: a.label,
    price: a.price,
    active: a.active !== false,
  }));
};

settingSchema.statics.getAddonsMap = function (settingsDoc) {
  const map = {};
  for (const item of this.getAddonsList(settingsDoc)) {
    if (item.active) map[item.key] = { label: item.label, price: item.price };
  }
  return map;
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
