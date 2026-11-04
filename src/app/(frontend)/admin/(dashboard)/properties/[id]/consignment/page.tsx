'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, Printer } from 'lucide-react'
import html2canvas from 'html2canvas'
import { Property } from '@/types/property'
import { getPropertyByIdAction, getSettingsAction } from '@/app/actions'
import ConsignmentSummary from '@/components/admin/report/ConsignmentSummary'

export default function ConsignmentPage() {
  const params = useParams()
  const router = useRouter()
  const propertyId = params.id as string
  const [property, setProperty] = useState<Property | null>(null)
  const [settings, setSettings] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([getPropertyByIdAction(propertyId), getSettingsAction()]).then(([prop, siteSettings]) => {
      if (!prop) router.push('/admin/properties')
      setProperty(prop)
      setSettings(siteSettings)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [propertyId, router])

  const saveAsImage = async () => {
    if (!reportRef.current) return
    setSaving(true)
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#f8f7ef',
        windowWidth: 1200,
        windowHeight: reportRef.current.scrollHeight,
        scrollX: 0,
        scrollY: -window.scrollY,
        logging: false,
      })
      const link = document.createElement('a')
      link.href = canvas.toDataURL('image/jpeg', 0.92)
      link.download = `consignment-summary-${property?.property_code || property?.id || 'property'}.jpg`
      link.click()
    } finally { setSaving(false) }
  }

  if (loading || !property) return <div className="p-8 text-center text-gray-500">กำลังโหลด...</div>

  return <div className="min-h-screen bg-gray-100 pb-10">
    <div className="bg-white border-b sticky top-0 z-50 print:hidden"><div className="max-w-[1200px] mx-auto px-4 py-4 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><Link href={`/admin/properties/${propertyId}/report`} className="p-2 hover:bg-gray-100 rounded-full"><ArrowLeft size={22} /></Link><div><h1 className="font-bold text-lg">ใบสรุปฝากขาย</h1><p className="text-sm text-gray-500">{property.title}</p></div></div><div className="flex gap-2"><button onClick={saveAsImage} disabled={saving} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-bold disabled:opacity-50"><Download size={18} />{saving ? 'กำลังบันทึก...' : 'บันทึกเป็นรูปภาพ'}</button><button onClick={() => window.print()} className="flex items-center gap-2 bg-gray-800 text-white px-4 py-2 rounded-lg font-bold"><Printer size={18} />พิมพ์</button></div></div></div>
    <div className="overflow-x-auto py-8 print:p-0"><div ref={reportRef} className="w-[1200px] mx-auto shadow-xl print:shadow-none"><ConsignmentSummary property={property} settings={settings} isSavingImage={saving} /></div></div>
  </div>
}
