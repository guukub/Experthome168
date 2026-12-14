'use client'

import { useEffect, useMemo, useState } from 'react'
import { Calculator, FileText, Home, MapPin, Phone, Tag } from 'lucide-react'
import { Property } from '@/types/property'
import { savePropertyConsignmentSettingsAction } from '@/app/actions'

type TaxMode = 'stamp' | 'specific'
type TransferFeeRate = 0.01 | 2
type CommissionRate = 3 | 4

interface ConsignmentSummaryProps {
  property: Property
  settings?: any
  isSavingImage?: boolean
}

const money = (value: number) => value.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function ConsignmentSummary({ property, settings, isSavingImage = false }: ConsignmentSummaryProps) {
  const [appraisalPrice, setAppraisalPrice] = useState(property.appraisal_price?.toString() || '')
  const [taxMode, setTaxMode] = useState<TaxMode>(property.consignment_tax_mode || 'stamp')
  const [transferFeeRate, setTransferFeeRate] = useState<TransferFeeRate>(property.consignment_transfer_fee_rate || 2)
  const [commissionRate, setCommissionRate] = useState<CommissionRate>(property.consignment_commission_rate || 3)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      savePropertyConsignmentSettingsAction(property.id, {
        appraisal_price: appraisalPrice === '' ? undefined : Number(appraisalPrice),
        consignment_tax_mode: taxMode,
        consignment_transfer_fee_rate: transferFeeRate,
        consignment_commission_rate: commissionRate,
      }).catch((error) => console.error('Failed to auto-save consignment settings', error))
    }, 500)
    return () => window.clearTimeout(timer)
  }, [appraisalPrice, commissionRate, property.id, taxMode, transferFeeRate])

  const salePrice = Number(property.price) || 0
  const appraisal = Number(appraisalPrice) || 0
  const taxableBase = Math.max(salePrice, appraisal)

  const costs = useMemo(() => {
    const transferFee = appraisal * (transferFeeRate / 100)
    const withholdingTax = appraisal * 0.025
    const specialTax = taxableBase * (taxMode === 'stamp' ? 0.005 : 0.033)
    const commission = salePrice * (commissionRate / 100)
    const total = transferFee + withholdingTax + specialTax + commission
    return { transferFee, withholdingTax, specialTax, commission, total, net: salePrice - total }
  }, [appraisal, commissionRate, salePrice, taxMode, taxableBase, transferFeeRate])

  const agentName = property.agent_info?.name || settings?.agentName || 'Expert Home 168'
  const phone = property.agent_info?.phone || settings?.phone || '-'
  const lineId = property.agent_info?.line_id || settings?.lineId || '-'
  const propertyLocation = [property.address, property.location, property.district, property.province].filter(Boolean).join(' ')

  return (
    <div className="bg-[#f8f7ef] text-[#173e25] min-h-[1697px] font-sans">
      <header className="relative h-[180px] bg-gradient-to-r from-[#1d5b2b] to-[#4e8745] text-white px-12 text-center">
        <div className="absolute left-12 top-1/2 -translate-y-1/2 flex items-center justify-center w-24 h-24 rounded-full bg-white shadow-lg overflow-hidden">
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" crossOrigin="anonymous" referrerPolicy="no-referrer" className="w-full h-full rounded-full object-cover p-0" />
          ) : (
            <Home size={56} strokeWidth={2.4} className="text-[#245b31]" />
          )}
        </div>
        <p className="absolute top-7 left-0 right-0 text-3xl font-black leading-tight tracking-tight">สรุปรายละเอียดทรัพย์และประมาณการค่าใช้จ่ายในการฝากขาย</p>
        <div className="absolute top-[78px] left-1/2 -translate-x-1/2 inline-flex items-center rounded-full bg-white/95 text-[#245b31] px-10 py-2 text-2xl font-black leading-none"><span className="relative -top-1">Experthome168 | ตี๋บางบอน</span></div>
        <p className="absolute top-[132px] left-0 right-0 text-lg leading-tight text-white/90">เอกสารสรุปเบื้องต้นเพื่อประกอบการตัดสินใจของเจ้าของทรัพย์</p>
      </header>

      <main className="p-8 space-y-6">
        <section className="grid grid-cols-12 gap-5">
          <div className="col-span-7 rounded-2xl border-2 border-[#8eac72] bg-white overflow-hidden">
            <div className="bg-gradient-to-r from-[#376e3b] to-[#57864e] text-white px-6 py-4 text-2xl font-black flex items-center gap-3"><FileText /> รายละเอียดทรัพย์</div>
            <div className="p-5 space-y-3 text-lg">
              <Row icon={<Home size={25} />} label="ประเภททรัพย์" value={property.property_type || '-'} />
              <Row icon={<Tag size={25} />} label="ชื่อโครงการ" value={property.project_name || property.title || '-'} />
              <Row icon={<MapPin size={25} />} label="ที่ตั้งทรัพย์" value={propertyLocation || property.location || '-'} />
              <Row label="เนื้อที่ดิน / พื้นที่ใช้สอย" value={`${property.land_size || '-'} / ${property.usable_area || '-'}`} />
              <Row label="ขนาดห้อง" value={`${property.bedrooms || 0} ห้องนอน / ${property.bathrooms || 0} ห้องน้ำ / ${property.parking || 0} ที่จอดรถ`} />
              <Row label="รหัสทรัพย์" value={property.property_code || property.id.slice(-8).toUpperCase()} />
            </div>
          </div>

          <div className="col-span-5 rounded-2xl border-2 border-[#8eac72] bg-white overflow-hidden">
            <div className="bg-gradient-to-r from-[#376e3b] to-[#57864e] text-white px-6 py-4 text-2xl font-black flex items-center gap-3"><Tag /> ข้อมูลราคา</div>
            <div className="p-5 space-y-4">
              <PriceBox label="ราคาขาย" value={salePrice} />
              <label className="block rounded-xl bg-[#f4f0dc] p-4">
                <span className="block text-lg font-bold mb-2">ราคาประเมินกรมที่ดิน (กรอกเอง)</span>
                <input type="text" inputMode="numeric" value={appraisalPrice ? Number(appraisalPrice).toLocaleString('th-TH') : ''} onChange={(e) => setAppraisalPrice(e.target.value.replace(/[^0-9]/g, ''))} placeholder="กรอกราคา" className="w-full rounded-lg border border-[#c9c6aa] bg-white px-3 py-2 text-2xl font-black text-[#1b4e29] outline-none focus:ring-2 focus:ring-[#57864e]" />
              </label>
              <div className="rounded-xl bg-[#245f2e] text-white p-5">
                <div className="text-lg font-bold">ราคาฝากขายที่ตกลง</div>
                <div className="text-3xl font-black">{money(salePrice)} บาท</div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border-2 border-[#8eac72] bg-white overflow-hidden">
          <div className="bg-gradient-to-r from-[#376e3b] to-[#57864e] text-white px-6 py-4 text-2xl font-black flex items-center gap-3"><Calculator /> ประมาณการค่าใช้จ่ายในการโอน</div>
          <div className="p-5">
            <table className="w-full table-fixed text-lg border-collapse">
              <colgroup><col className="w-[27%]" /><col className="w-[20%]" /><col className="w-[29%]" /><col className="w-[24%]" /></colgroup>
              <thead><tr className="bg-[#ebe6c6] text-left"><th className="p-3">รายการ</th><th className="p-3 text-center">อัตรา</th><th className="p-3">คำนวณจาก</th><th className="p-3 text-right">ประมาณการ</th></tr></thead>
              <tbody>
                <tr className="border-b border-[#ddd9c2]"><td className="p-3 align-top">ค่าธรรมเนียมโอน</td><td className="p-2 text-center align-top">{isSavingImage ? <span className="font-bold text-[#245b31]">{transferFeeRate.toFixed(2)}%</span> : <div className="relative -top-1 flex w-full max-w-[180px] gap-1 mx-auto"><button type="button" onClick={() => setTransferFeeRate(0.01)} className={`flex-1 rounded border px-1 py-1 text-sm leading-tight whitespace-nowrap ${transferFeeRate === 0.01 ? 'border-[#245b31] bg-[#245b31] text-white font-bold' : 'border-[#c9c6aa] bg-white text-[#245b31]'}`}>0.01%</button><button type="button" onClick={() => setTransferFeeRate(2)} className={`flex-1 rounded border px-1 py-1 text-sm leading-tight whitespace-nowrap ${transferFeeRate === 2 ? 'border-[#245b31] bg-[#245b31] text-white font-bold' : 'border-[#c9c6aa] bg-white text-[#245b31]'}`}>2.00%</button></div>}</td><td className="p-3 align-top">ราคาประเมินกรมที่ดิน</td><td className="p-3 text-right align-top font-bold">{money(costs.transferFee)} บาท</td></tr>
                <ExpenseRow label="ภาษีเงินได้หัก ณ ที่จ่าย" rate="2.50%" base="ราคาประเมินกรมที่ดิน" value={costs.withholdingTax} />
                <tr className="border-b border-[#ddd9c2]"><td className="p-2 align-top leading-tight">อากร / ภาษีธุรกิจเฉพาะ</td><td className="p-2 text-center align-top leading-tight">{isSavingImage ? <span className="font-bold text-[#245b31]">{taxMode === 'stamp' ? 'อากร 0.50%' : 'ภาษีธุรกิจ 3.30%'}</span> : <div className="relative -top-1 flex w-full max-w-[180px] flex-col gap-1 mx-auto"><button type="button" onClick={() => setTaxMode('stamp')} className={`w-full rounded border px-1 py-1 text-sm leading-tight whitespace-nowrap ${taxMode === 'stamp' ? 'border-[#245b31] bg-[#245b31] text-white font-bold' : 'border-[#c9c6aa] bg-white text-[#245b31]'}`}>อากร 0.50%</button><button type="button" onClick={() => setTaxMode('specific')} className={`w-full rounded border px-1 py-1 text-sm leading-tight whitespace-nowrap ${taxMode === 'specific' ? 'border-[#245b31] bg-[#245b31] text-white font-bold' : 'border-[#c9c6aa] bg-white text-[#245b31]'}`}>ภาษีธุรกิจ 3.30%</button></div>}</td><td className="p-2 align-top leading-tight">ราคาที่สูงกว่าระหว่างราคาขายและราคาประเมิน</td><td className="p-2 text-right align-top leading-tight font-bold">{money(costs.specialTax)} บาท</td></tr>
                <tr className="border-b border-[#ddd9c2]"><td className="p-3 align-top">ค่าคอมมิชชัน</td><td className="p-2 text-center align-top">{isSavingImage ? <span className="font-bold text-[#245b31]">{commissionRate}.00%</span> : <div className="relative -top-1 flex w-full max-w-[180px] gap-1 mx-auto"><button type="button" onClick={() => setCommissionRate(3)} className={`flex-1 rounded border px-1 py-1 text-sm leading-tight whitespace-nowrap ${commissionRate === 3 ? 'border-[#245b31] bg-[#245b31] text-white font-bold' : 'border-[#c9c6aa] bg-white text-[#245b31]'}`}>3.00%</button><button type="button" onClick={() => setCommissionRate(4)} className={`flex-1 rounded border px-1 py-1 text-sm leading-tight whitespace-nowrap ${commissionRate === 4 ? 'border-[#245b31] bg-[#245b31] text-white font-bold' : 'border-[#c9c6aa] bg-white text-[#245b31]'}`}>4.00%</button></div>}</td><td className="p-3 align-top">ราคาขาย</td><td className="p-3 text-right align-top font-bold">{money(costs.commission)} บาท</td></tr>
              </tbody>
            </table>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f0e7c3] px-6 py-4 text-2xl font-black"><span>รวมค่าใช้จ่ายทั้งหมด</span><span>{money(costs.total)} บาท</span></div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#205d2c] px-6 py-5 text-white text-3xl font-black"><span>เงินรับสุทธิ</span><span>{money(costs.net)} บาท</span></div>
          </div>
        </section>

        <section className="grid grid-cols-12 gap-5">
          <div className="col-span-7 rounded-2xl border-2 border-[#8eac72] bg-white p-6"><h3 className="text-2xl font-black mb-4">หมายเหตุ</h3><ul className="list-disc pl-6 space-y-3 text-lg"><li>ตัวเลขนี้เป็นการประมาณการเบื้องต้น ค่าใช้จ่ายจริงอาจเปลี่ยนแปลงตามเงื่อนไขของสำนักงานที่ดิน</li><li>ราคาประเมินกรมที่ดินเป็นข้อมูลที่ผู้จัดทำเอกสารกรอกเพื่อใช้ประกอบการคำนวณ</li><li>อากร/ภาษีธุรกิจเฉพาะและค่าคอมมิชชันสามารถเลือกได้จากตัวเลือกด้านบน</li></ul></div>
          <div className="col-span-5 rounded-2xl border-2 border-[#8eac72] bg-white p-5 relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none w-32 h-32"><svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><path fill="#065f46" d="M44.7,-76.4C58.8,-69.2,71.8,-59.1,79.6,-46.3C87.4,-33.5,90.1,-18.1,88.9,-3.3C87.7,11.5,82.5,25.8,74.5,38C66.5,50.2,55.6,60.3,42.8,68.2C30,76.1,15,81.8,0.3,81.3C-14.4,80.8,-28.7,74.1,-41.8,66.1C-54.9,58.1,-66.6,48.8,-74.6,36.5C-82.6,24.2,-86.8,8.8,-85.4,-6C-84,-20.8,-76.9,-35,-66.8,-46.1C-56.7,-57.2,-43.6,-65.2,-30.2,-72.7C-16.8,-80.2,-3.1,-87.2,10.6,-86.1C24.3,-85,30.6,-83.6,44.7,-76.4Z" transform="translate(100 100)" /></svg></div>
            <h3 className="text-2xl font-black mb-4 relative z-10">ช่องทางติดต่อ</h3>
            <div className="flex gap-4 items-center mb-4 relative z-10">
              <img src={property.agent_info?.image_url || settings?.agentProfileUrl || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&q=80'} alt="ผู้ติดต่อ" crossOrigin="anonymous" referrerPolicy="no-referrer" className="w-20 h-20 rounded-full border-2 border-[#d5b85a] object-cover bg-gray-100 shrink-0" />
              <div><div className="font-extrabold text-xl text-[#245b31]">{agentName}</div><div className="text-sm text-gray-600">ผู้เชี่ยวชาญด้านอสังหาริมทรัพย์</div></div>
            </div>
            <div className="space-y-2 text-lg font-bold text-[#245b31] relative z-10 ml-2">
              <div className="flex items-center gap-2"><span className="w-7 h-7 rounded-full bg-[#3f8147] text-white flex items-center justify-center"><Phone size={14} /></span>{phone}</div>
              <div className="flex items-center gap-2"><span className="h-7 rounded bg-green-500 text-white flex items-center justify-center text-[11px] font-black px-2 tracking-wider">LINE</span>{lineId}</div>
            </div>
            <div className="mt-4 text-center font-bold text-[#245b31] italic relative z-10">&quot;พร้อมดูแลทุกขั้นตอน จนกว่าจะได้บ้านที่ใช่&quot;</div>
          </div>
        </section>
      </main>
      <footer className="bg-[#205d2c] text-white text-center py-5 text-xl font-bold">ความรู้สร้างความมั่นใจ • ความจริงใจสร้างความไว้วางใจ • สัญญาปิดสร้างมาตรฐาน</footer>
    </div>
  )
}

function Row({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return <div className="grid grid-cols-[32px_190px_1fr] items-center border-b border-[#e4e1ce] pb-2"><span>{icon}</span><span className="font-bold">{label}</span><span className="font-medium">{value}</span></div>
}

function PriceBox({ label, value }: { label: string; value: number }) {
  return <div className="rounded-xl bg-[#f4f0dc] p-4"><div className="text-lg font-bold">{label}</div><div className="text-3xl font-black">{money(value)} บาท</div></div>
}

function ExpenseRow({ label, rate, base, value }: { label: string; rate: string; base: string; value: number }) {
  return <tr className="border-b border-[#ddd9c2]"><td className="p-3">{label}</td><td className="p-3 text-center">{rate}</td><td className="p-3">{base}</td><td className="p-3 text-right font-bold">{money(value)} บาท</td></tr>
}
