'use server'

import { Property as PropertyType } from '@/types/property'
import { formatLandSize, LandSizeInput } from '@/lib/land-size'
import { revalidatePath } from 'next/cache'
import connectToDatabase from '@/lib/mongodb'
import PropertyModel from '@/models/Property'
import PropertyLeadModel from '@/models/PropertyLead'
import PropertyMonthlyStatModel from '@/models/PropertyMonthlyStat'
import { PropertyLead, PropertyMonthlyStat } from '@/types/property'
// Helper to convert Mongoose document to plain plain object for Next.js actions
const toPlainObject = (doc: any) => {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : doc;
  // Convert _id to id if not already done, and stringify ObjectIds
  if (obj._id) {
    obj.id = obj._id.toString();
    delete obj._id;
  }
  // Remove Mongoose internals
  delete obj.__v;
  
  // Recursively stringify dates or objectids
  return JSON.parse(JSON.stringify(obj));
}

export async function savePropertyAction(data: PropertyType, isEdit: boolean, landSize?: LandSizeInput) {
  if (landSize) data = { ...data, land_size: formatLandSize(landSize) }
  await connectToDatabase()
  
  if (isEdit && data.id) {
    await PropertyModel.findByIdAndUpdate(data.id, data, { returnDocument: 'after' })
  } else {
    // New property
    // Generate a unique slug if not provided, or ensure uniqueness
    let slug = data.slug || `${data.property_type}-${data.location}-${Date.now()}`
    
    // Check if slug exists
    const existing = await PropertyModel.findOne({ slug })
    if (existing) {
      slug = `${slug}-${Date.now()}`
    }
    
    const newProperty = new PropertyModel({
      ...data,
      slug,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    
    // Remove the temporary id if it was set by the frontend
    if (newProperty.id && newProperty.id.length < 24) {
      newProperty._id = undefined
    }
    
    await newProperty.save()
  }
  
  revalidatePath('/', 'layout')
}

export async function deletePropertyAction(id: string) {
  await connectToDatabase()
  await PropertyModel.findByIdAndDelete(id)
  
  revalidatePath('/', 'layout')
}

export async function updatePropertyStatusAction(id: string, status: PropertyType['status']) {
  await connectToDatabase()
  await PropertyModel.findByIdAndUpdate(id, { status })
  
  revalidatePath('/', 'layout')
}

export async function updatePropertyContractDateAction(id: string, contractDate: string) {
  await connectToDatabase()
  await PropertyModel.findByIdAndUpdate(id, { contract_date: contractDate })
  
  revalidatePath('/', 'layout')
}

export async function savePropertyDocumentsAction(id: string, documents: any[]) {
  await connectToDatabase()
  await PropertyModel.findByIdAndUpdate(id, { documents })
  
  revalidatePath('/', 'layout')
}

export async function savePropertyPriceChangesAction(id: string, priceChanges: any[]) {
  await connectToDatabase()
  await PropertyModel.findByIdAndUpdate(id, { price_changes: priceChanges })
  
  revalidatePath('/', 'layout')
}

export async function savePropertyConsignmentSettingsAction(
  id: string,
  settings: {
    appraisal_price?: number
    consignment_tax_mode: 'stamp' | 'specific'
    consignment_transfer_fee_rate: 0.01 | 2
    consignment_commission_rate: 3 | 4
  }
) {
  await connectToDatabase()
  await PropertyModel.findByIdAndUpdate(id, settings)
  revalidatePath(`/admin/properties/${id}/consignment`)
}

export async function togglePropertyVisibleAction(id: string) {
  await connectToDatabase()
  const prop = await PropertyModel.findById(id)
  if (prop) {
    prop.is_visible = !prop.is_visible
    await prop.save()
  }
  
  revalidatePath('/', 'layout')
}

export async function togglePropertyFeaturedAction(id: string) {
  await connectToDatabase()
  const prop = await PropertyModel.findById(id)
  if (prop) {
    prop.is_featured = !prop.is_featured
    await prop.save()
  }
  
  revalidatePath('/', 'layout')
}

export async function togglePropertyReportAction(id: string) {
  await connectToDatabase()
  const prop = await PropertyModel.findById(id)
  if (prop) {
    prop.is_report = prop.is_report === undefined ? false : !prop.is_report
    await prop.save()
  }
  
  revalidatePath('/', 'layout')
}

export async function updatePropertyCustomerCodeAction(id: string, customerCode: string) {
  await connectToDatabase()
  await PropertyModel.findByIdAndUpdate(id, { customer_code: customerCode.trim() })
  revalidatePath('/admin/reports', 'page')
}

export async function saveReportOrderAction(ids: string[]) {
  await connectToDatabase()
  const updates = ids
    .filter(id => typeof id === 'string' && id.length > 0)
    .map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { report_order: index } },
      },
    }))
  if (updates.length > 0) {
    await PropertyModel.bulkWrite(updates, { ordered: false })
  }
  revalidatePath('/admin/reports', 'page')
}

export async function getPropertiesAction() {
  await connectToDatabase()
  
  let properties = await PropertyModel.find({}).sort({ created_at: -1 })
  
    // Auto-seed if completely empty (first time running)
    if (properties.length === 0) {
      const { sampleProperties } = await import('@/lib/sample-data')
      const { generateSlug } = await import('@/lib/utils')
      
      // Transform sample data for insertion
      const docs = sampleProperties.map(p => {
        const { id, ...rest } = p
        return {
          ...rest,
          slug: generateSlug(rest.title) + '-' + Math.random().toString(36).substring(7)
        }
      })
      
      try {
        await PropertyModel.insertMany(docs)
        properties = await PropertyModel.find({}).sort({ created_at: -1 })
      } catch (e) {
        console.error("Error seeding sample data:", e)
      }
    }
    
    return properties.map(toPlainObject) as PropertyType[]
  }

export async function getPropertyByIdAction(id: string) {
  await connectToDatabase()
  const property = await PropertyModel.findById(id)
  return toPlainObject(property) as PropertyType | null
}

export async function getReportOverviewAction(month: string) {
  await connectToDatabase()

  const loadedProperties = await PropertyModel.find({ is_report: { $ne: false } })
    .select('_id title property_code customer_code property_type images price rent_price report_order created_at')
    .sort({ created_at: 1 })
    .lean()
  const properties = loadedProperties.filter(property => property && property._id)
  const currentOrders = properties.map(property => property.report_order).filter((order): order is number => typeof order === 'number')
  let nextOrder = currentOrders.length > 0 ? Math.max(...currentOrders) + 1 : 0
  const missingOrderUpdates: Array<{ updateOne: { filter: { _id: unknown }, update: { $set: { report_order: number } } } }> = []
  for (const property of properties) {
    if (typeof property.report_order !== 'number') {
      property.report_order = nextOrder++
      missingOrderUpdates.push({
        updateOne: {
          filter: { _id: property._id },
          update: { $set: { report_order: property.report_order } },
        },
      })
    }
  }
  if (missingOrderUpdates.length > 0) {
    await PropertyModel.bulkWrite(missingOrderUpdates, { ordered: false })
  }
  properties.sort((a, b) => (a.report_order ?? Number.MAX_SAFE_INTEGER) - (b.report_order ?? Number.MAX_SAFE_INTEGER))
  const propertyIds = properties.map(property => property._id)
  const stats = await PropertyMonthlyStatModel.find({ property_id: { $in: propertyIds }, month })
    .select('property_id month living_insider_views living_insider_leads ddproperty_views ddproperty_leads propertyhub_views propertyhub_leads')
    .lean()
  const statsByProperty = new Map(
    stats
      .filter(stat => stat && stat.property_id)
      .map(stat => [stat.property_id.toString(), toPlainObject(stat)])
  )

  return properties.map(property => {
    const plain = toPlainObject(property)
    return {
      ...plain,
      monthlyStat: property._id ? statsByProperty.get(property._id.toString()) || null : null,
    }
  })
}

export async function getSettingsAction() {
  await connectToDatabase()
  const { default: Settings } = await import('@/models/Settings')
  try {
    const settings = await Settings.findOne()
    const DEFAULT_SETTINGS = {
      phone: '081-123-4567',
      lineId: '@teebangbon',
      lineUrl: 'https://line.me/ti/p/~@teebangbon',
      facebook: 'facebook.com/teebangbon',
      facebookUrl: 'https://facebook.com/teebangbon',
      tiktok: 'TikTok: teebangbon',
      tiktokUrl: 'https://www.tiktok.com/@teebangbon',
      email: 'info@teebangbon.com',
      portfolioImages: [],
      address: 'บางบอน กรุงเทพมหานคร และพื้นที่ใกล้เคียง (หนองแขม · พุทธบูชา · บางแค · อ้อมน้อย)',
      workingHours: 'เปิดทุกวัน จันทร์–อาทิตย์ 8:00–20:00 น.',
      heroBgUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1600&q=80',
      propertyTypes: ['บ้านเดี่ยว', 'ทาวน์เฮ้าส์', 'คอนโด', 'ที่ดิน', 'อาคารพาณิชย์']
    }

    if (!settings) {
      return DEFAULT_SETTINGS
    }
    
    const settingsObj = settings.toObject({ virtuals: true })
    const mergedSettings = { ...DEFAULT_SETTINGS, ...settingsObj }
    
    return toPlainObject(mergedSettings)
  } catch (error) {
    console.error('Error in getSettingsAction:', error)
    return null
  }
}

export async function getPropertyLeadsAction(propertyId: string) {
  await connectToDatabase()
  const leads = await PropertyLeadModel.find({ property_id: propertyId }).sort({ contact_date: -1 })
  return leads.map(toPlainObject) as PropertyLead[]
}

export async function savePropertyLeadAction(data: any) {
  await connectToDatabase()
  if (data.id) {
    await PropertyLeadModel.findByIdAndUpdate(data.id, data)
  } else {
    const newLead = new PropertyLeadModel(data)
    await newLead.save()
  }
  revalidatePath('/', 'layout')
}

export async function deletePropertyLeadAction(id: string) {
  await connectToDatabase()
  await PropertyLeadModel.findByIdAndDelete(id)
  revalidatePath('/', 'layout')
}

export async function getMonthlyStatAction(propertyId: string, month: string) {
  await connectToDatabase()
  const stat = await PropertyMonthlyStatModel.findOne({ property_id: propertyId, month })
  return toPlainObject(stat) as PropertyMonthlyStat | null
}

export async function saveMonthlyStatAction(propertyId: string, month: string, data: any) {
  await connectToDatabase()
  const filter = { property_id: propertyId, month }
  const update = { ...data, property_id: propertyId, month }
  
  await PropertyMonthlyStatModel.findOneAndUpdate(filter, update, {
    upsert: true,
    returnDocument: 'after',
    setDefaultsOnInsert: true
  })
  
  revalidatePath('/', 'layout')
}

export async function getAllMonthlyStatsAction(propertyId: string) {
  await connectToDatabase()
  const stats = await PropertyMonthlyStatModel.find({ property_id: propertyId }).sort({ month: -1 })
  return stats.map(toPlainObject) as PropertyMonthlyStat[]
}

