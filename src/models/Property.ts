import mongoose from 'mongoose'

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  property_type: { type: String, required: true },
  property_code: { type: String },
  customer_code: { type: String },
  project_name: { type: String },
  location: { type: String, required: true },
  province: { type: String },
  district: { type: String },
  tambon: { type: String },
  postcode: { type: String },
  address: { type: String },
  price: { type: Number, default: 0 },
  original_price: { type: Number },
  rent_price: { type: Number },
  status: { type: String, required: true },
  land_size: { type: String },
  usable_area: { type: String },
  bedrooms: { type: Number },
  bathrooms: { type: Number },
  parking: { type: Number },
  direction: { type: String },
  description: { type: String },
  video_url: { type: String },
  map_url: { type: String },
  highlights: [{ type: String }],
  is_featured: { type: Boolean, default: false },
  is_visible: { type: Boolean, default: true },
  is_report: { type: Boolean, default: true },
  report_order: { type: Number },
  images: [{ type: String }],
  negotiable_price: { type: Number },
  appraisal_price: { type: Number },
  consignment_tax_mode: { type: String, enum: ['stamp', 'specific'], default: 'stamp' },
  consignment_transfer_fee_rate: { type: Number, enum: [0.01, 2], default: 2 },
  consignment_commission_rate: { type: Number, enum: [3, 4], default: 3 },
  listing_date: { type: String },
  contract_date: { type: String },
  marketing_stats: {
    living_insider_views: { type: Number, default: 0 },
    living_insider_leads: { type: Number, default: 0 },
    ddproperty_views: { type: Number, default: 0 },
    ddproperty_leads: { type: Number, default: 0 },
    propertyhub_views: { type: Number, default: 0 },
    propertyhub_leads: { type: Number, default: 0 },
  },
  agent_info: {
    name: { type: String },
    phone: { type: String },
    line_id: { type: String },
    image_url: { type: String },
  },
  documents: [{
    id: String,
    url: String,
    name: String,
    note: String,
    type: { type: String }, // 'image', 'pdf', etc. Mongoose requires { type: String } for fields named 'type'
    created_at: String
  }],
  price_changes: [{
    date: String,
    price: String
  }]
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } // map to typescript interface
})

// Mongoose adds _id, but we use 'id' in our frontend code. 
// Let's create a virtual 'id' that maps to '_id'.
propertySchema.virtual('id').get(function(this: any) {
  return this._id.toHexString();
});

// Ensure virtual fields are serialized.
propertySchema.set('toJSON', {
  virtuals: true
});
propertySchema.set('toObject', {
  virtuals: true
});

const Property = mongoose.models.Property || mongoose.model('Property', propertySchema)

export default Property
