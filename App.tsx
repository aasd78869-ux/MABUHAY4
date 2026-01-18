
import React, { useState, useEffect, useRef } from 'react';
import { ViewState, Language, Attraction, SiteData, HeroSlide, Booking, BookingStatus, AboutPHContent, CustomSection, CustomItem } from './types';
import { DEFAULT_SITE_DATA, VISA_DATA } from './constants';
import { db, storage } from './firebase';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  setDoc, 
  deleteDoc, 
  query,
  getDocs,
  getDoc,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { 
  ref, 
  uploadBytes, 
  getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// --- Utilities ---

const convertToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

// --- Components ---

const SectionBanner: React.FC<{ image: string; title: string; subtitle: string; lang: Language }> = ({ image, title, subtitle, lang }) => (
  <div className="relative h-[50vh] md:h-[65vh] flex items-center justify-center overflow-hidden mb-16">
    <img src={image} className="absolute inset-0 w-full h-full object-cover scale-105" alt="" />
    <div className="absolute inset-0 bg-gradient-to-t from-blue-950 via-blue-950/40 to-transparent"></div>
    <div className="relative z-10 text-center container mx-auto px-4 mt-20">
      <h1 className="text-4xl md:text-7xl font-black text-white mb-6 drop-shadow-2xl leading-tight">{title}</h1>
      <p className="text-white/90 text-sm md:text-2xl max-w-3xl mx-auto font-bold bg-black/20 backdrop-blur-sm p-4 rounded-2xl inline-block">{subtitle}</p>
    </div>
  </div>
);

const PHLogo = ({ light = false }) => (
  <div className="flex items-center gap-2 cursor-pointer group">
    <div className={`w-10 h-10 md:w-12 md:h-12 ${light ? 'bg-white/10 backdrop-blur-md border-white/20' : 'bg-white shadow-lg border-gray-100'} rounded-2xl flex items-center justify-center border group-hover:scale-110 transition-transform`}>
      <div className="relative w-6 h-6 md:w-8 md:h-8">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <circle cx="50" cy="50" r="45" fill="none" stroke={light ? "#fff" : "#0038A8"} strokeWidth="2" />
          <circle cx="50" cy="50" r="15" fill="#FCD116" />
        </svg>
      </div>
    </div>
    <div className="flex flex-col">
      <span className={`text-lg md:text-xl font-black ${light ? 'text-white' : 'text-blue-900'} leading-none uppercase tracking-tighter`}>MABUHAY</span>
      <span className={`text-[8px] md:text-[10px] font-bold ${light ? 'text-red-400' : 'text-red-600'} tracking-[0.2em] uppercase`}>Philippines</span>
    </div>
  </div>
);

const ConfirmationModal: React.FC<{
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  lang: Language;
}> = ({ isOpen, title, message, onConfirm, onCancel, lang }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[400] bg-blue-950/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
        <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6">🗑️</div>
        <h3 className="text-xl font-black text-blue-900 mb-4">{title}</h3>
        <p className="text-gray-500 font-bold text-sm mb-8 leading-relaxed">{message}</p>
        <div className="flex gap-4">
          <button 
            onClick={onCancel} 
            className="flex-1 py-4 bg-gray-100 rounded-2xl font-black text-gray-500 hover:bg-gray-200 transition"
          >
            {lang === 'AR' ? 'إلغاء' : 'Cancel'}
          </button>
          <button 
            onClick={() => { onConfirm(); onCancel(); }} 
            className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-black shadow-xl shadow-red-600/20 hover:scale-105 active:scale-95 transition"
          >
            {lang === 'AR' ? 'تأكيد الحذف' : 'Delete Now'}
          </button>
        </div>
      </div>
    </div>
  );
};

const PlanningBar: React.FC<{ lang: Language; onAction: () => void; isVisible: boolean }> = ({ lang, onAction, isVisible }) => {
  if (!isVisible) return null;
  return (
    <div className="fixed bottom-0 left-0 right-0 z-[140] bg-white/95 backdrop-blur-xl border-t border-blue-50 shadow-[0_-15px_40px_rgba(0,0,0,0.1)] p-4 md:p-6 animate-in slide-in-from-bottom duration-500">
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className={`flex items-center gap-4 ${lang === 'AR' ? 'flex-row' : 'flex-row-reverse'}`}>
          <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-2xl shadow-inner">🗺️</div>
          <div className={`flex flex-col ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
            <h4 className="text-base md:text-lg font-black text-blue-900 leading-tight">
              {lang === 'AR' ? 'خطّط لرحلتك مع مستشار مابوهاي' : 'Plan your trip with Mabuhay Expert'}
            </h4>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Customized Itineraries & Booking</p>
          </div>
        </div>
        <button onClick={onAction} className="w-full md:w-auto bg-red-600 text-white px-10 py-4 rounded-2xl font-black text-sm shadow-red-600/30 shadow-2xl hover:scale-105 active:scale-95 transition-all">
          {lang === 'AR' ? 'ابدأ التخطيط الآن' : 'Start Planning Now'}
        </button>
      </div>
    </div>
  );
};

// --- Admin Editor Modal ---

const AdminItemModal: React.FC<{ 
  item: any; 
  onSave: (data: any) => void; 
  onClose: () => void; 
  lang: Language;
  category: string;
}> = ({ item, onSave, onClose, lang, category }) => {
  const [formData, setFormData] = useState(item || {
    id: `item-${Date.now()}`,
    name: { AR: '', EN: '', PH: '' },
    description: { AR: '', EN: '', PH: '' },
    location: { AR: '', EN: '', PH: '' },
    title: { AR: '', EN: '', PH: '' }, 
    subtitle: { AR: '', EN: '', PH: '' }, 
    images: [''],
    image: '', 
    category: category.toUpperCase(),
    hidden: false
  });
  const [uploading, setUploading] = useState(false);

  const isHeroSlide = category === 'heroSlides';
  const isCustomSection = category === 'customSections';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const base64 = await convertToBase64(file);
      if (isHeroSlide) {
        setFormData({ ...formData, image: base64 });
      } else {
        setFormData({ ...formData, images: [base64] });
      }
    } catch (err) {
      console.error(err);
      alert("Error processing image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-blue-950/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50 text-right">
          <button onClick={onClose} className="text-gray-400 text-2xl">×</button>
          <h3 className="text-xl font-black text-blue-900">{item ? 'تعديل العنصر' : 'إضافة عنصر جديد'}</h3>
        </div>
        
        <div className="p-8 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2 text-right">
              <label className="text-xs font-black text-gray-400 uppercase">الاسم/العنوان (عربي)</label>
              <input 
                value={(isHeroSlide || isCustomSection) ? formData.title?.AR || '' : formData.name?.AR || ''} 
                onChange={e => {
                  if (isHeroSlide || isCustomSection) setFormData({...formData, title: {...formData.title, AR: e.target.value}});
                  else setFormData({...formData, name: {...formData.name, AR: e.target.value}});
                }} 
                className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900 text-right" 
              />
            </div>
            <div className="space-y-2 text-left">
              <label className="text-xs font-black text-gray-400 uppercase">Name/Title (EN)</label>
              <input 
                value={(isHeroSlide || isCustomSection) ? formData.title?.EN || '' : formData.name?.EN || ''} 
                onChange={e => {
                  if (isHeroSlide || isCustomSection) setFormData({...formData, title: {...formData.title, EN: e.target.value}});
                  else setFormData({...formData, name: {...formData.name, EN: e.target.value}});
                }} 
                className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900" 
              />
            </div>
          </div>

          <div className="space-y-2 text-right">
            <label className="text-xs font-black text-gray-400 uppercase">الوصف (عربي)</label>
            <textarea 
              value={(isHeroSlide || isCustomSection) ? formData.description?.AR || formData.subtitle?.AR || '' : formData.description?.AR || ''} 
              onChange={e => {
                if (isHeroSlide) setFormData({...formData, subtitle: {...formData.subtitle, AR: e.target.value}});
                else if (isCustomSection) setFormData({...formData, description: {...formData.description, AR: e.target.value}});
                else setFormData({...formData, description: {...formData.description, AR: e.target.value}});
              }} 
              className="w-full p-4 bg-gray-50 rounded-2xl h-24 outline-none focus:ring-2 focus:ring-blue-900 text-right" 
            />
          </div>

          <div className="space-y-2 text-left">
            <label className="text-xs font-black text-gray-400 uppercase">Description (EN)</label>
            <textarea 
              value={(isHeroSlide || isCustomSection) ? formData.description?.EN || formData.subtitle?.EN || '' : formData.description?.EN || ''} 
              onChange={e => {
                if (isHeroSlide) setFormData({...formData, subtitle: {...formData.subtitle, EN: e.target.value}});
                else if (isCustomSection) setFormData({...formData, description: {...formData.description, EN: e.target.value}});
                else setFormData({...formData, description: {...formData.description, EN: e.target.value}});
              }} 
              className="w-full p-4 bg-gray-50 rounded-2xl h-24 outline-none focus:ring-2 focus:ring-blue-900" 
            />
          </div>

          {!isHeroSlide && !isCustomSection && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 text-right">
                <label className="text-xs font-black text-gray-400 uppercase">الموقع (عربي)</label>
                <input value={formData.location?.AR || ''} onChange={e => setFormData({...formData, location: {...formData.location, AR: e.target.value}})} className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900 text-right" />
              </div>
              <div className="space-y-2 text-left">
                <label className="text-xs font-black text-gray-400 uppercase">Location (EN)</label>
                <input value={formData.location?.EN || ''} onChange={e => setFormData({...formData, location: {...formData.location, EN: e.target.value}})} className="w-full p-4 bg-gray-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-blue-900" />
              </div>
            </div>
          )}

          {(!isCustomSection) && (
            <div className="space-y-2 text-right">
              <label className="text-xs font-black text-gray-400 uppercase">الصورة (Base64)</label>
              <div className="flex items-center gap-4 justify-end">
                <div className="flex flex-col gap-2 flex-1 items-end">
                  <input type="file" onChange={handleFileUpload} className="hidden" id="file-upload" />
                  <label htmlFor="file-upload" className="bg-blue-900 text-white px-6 py-3 rounded-xl cursor-pointer text-xs font-bold hover:bg-red-600 transition inline-block text-center w-full">
                    {uploading ? 'جاري التحويل...' : 'رفع صورة (Base64)'}
                  </label>
                  <textarea 
                    value={isHeroSlide ? formData.image : formData.images?.[0] || ''} 
                    onChange={e => {
                      if (isHeroSlide) setFormData({...formData, image: e.target.value});
                      else setFormData({...formData, images: [e.target.value]});
                    }} 
                    placeholder="رابط الصورة أو كود Base64" 
                    className="w-full p-3 bg-gray-50 rounded-xl text-[8px] h-12 outline-none overflow-hidden text-right" 
                  />
                </div>
                <div className="w-32 h-32 bg-gray-100 rounded-2xl overflow-hidden border-2 border-dashed border-gray-200">
                  {(isHeroSlide ? formData.image : formData.images?.[0]) && (
                    <img src={isHeroSlide ? formData.image : formData.images[0]} className="w-full h-full object-cover" alt="" />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-8 border-t border-gray-100 bg-gray-50 flex gap-4">
          <button onClick={onClose} className="px-8 py-4 text-gray-400 font-bold">إلغاء</button>
          <button onClick={() => onSave(formData)} className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black shadow-xl hover:scale-105 transition">حفظ التغييرات</button>
        </div>
      </div>
    </div>
  );
};

// --- Custom Section Components ---

const CustomSectionsHome: React.FC<{ sections: CustomSection[]; lang: Language }> = ({ sections, lang }) => (
  <div className="space-y-16 mt-8 pb-10">
    {sections.filter(s => !s.hidden).map((section) => (
      <div key={section.id} className="container mx-auto px-4">
        <div className="mb-8 text-center">
          <h2 className="text-xl md:text-2xl font-black text-blue-900 mb-2 uppercase">{section.title[lang]}</h2>
          <p className="text-gray-400 max-w-xl mx-auto font-bold text-xs">{section.description[lang]}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {section.items?.filter(i => !i.hidden).map((item) => (
            <div key={item.id} className="bg-white rounded-[2rem] overflow-hidden shadow-lg hover:shadow-xl transition group border border-gray-100 flex flex-col h-full">
              <div className="h-48 relative overflow-hidden">
                <img src={item.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" alt="" />
              </div>
              <div className={`p-6 flex flex-col flex-grow ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
                <h3 className="text-sm font-black text-blue-900 mb-2">{item.name[lang]}</h3>
                <p className="text-gray-400 text-[10px] mb-4 leading-relaxed line-clamp-3 flex-grow">{item.description[lang]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

// --- View Components ---

const VisaInfoView: React.FC<{ lang: Language; onBook: () => void }> = ({ lang, onBook }) => (
  <div className="container mx-auto px-4 py-12 animate-in fade-in duration-700">
    <SectionBanner 
      image="https://images.unsplash.com/photo-1555620146-512038753177?q=80&w=2000" 
      title={lang === 'AR' ? 'دليل التأشيرة للفلبين' : 'Philippines Visa Guide'} 
      subtitle={lang === 'AR' ? 'كل ما تحتاج معرفته عن دخول الفلبين' : 'Everything you need to know about entering the Philippines'} 
      lang={lang} 
    />
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      {VISA_DATA.map((section, idx) => (
        <div key={idx} className="bg-white rounded-[3rem] p-8 md:p-12 shadow-xl border border-gray-50">
          <h2 className={`text-2xl font-black text-blue-900 mb-8 ${lang === 'AR' ? 'text-right' : 'text-left'}`}>
            {(section.category as any)[lang] || section.category.EN}
          </h2>
          <div className="grid gap-6">
            {section.items.map((item, iIdx) => (
              <div key={iIdx} className={`p-6 rounded-2xl bg-gray-50 hover:bg-blue-50 transition-colors ${lang === 'AR' ? 'text-right border-r-4 border-blue-900' : 'text-left border-l-4 border-blue-900'}`}>
                <h3 className="font-black text-blue-900 mb-2">{(item.title as any)[lang] || item.title.EN}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{(item.details as any)[lang] || item.details.EN}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="text-center pt-8">
        <button onClick={onBook} className="bg-red-600 text-white px-12 py-5 rounded-[2rem] font-black text-xl shadow-2xl hover:scale-105 transition">
          {lang === 'AR' ? 'تواصل معنا للمساعدة عبر الواتساب' : 'Contact us for help via WhatsApp'}
        </button>
      </div>
    </div>
  </div>
);

// --- AboutPHView Component ---
const AboutPHView: React.FC<{ data: AboutPHContent | undefined; lang: Language; onNavigate: (view: ViewState) => void }> = ({ data, lang, onNavigate }) => {
  if (!data) return <div className="py-40 text-center font-black">جاري تحميل البيانات...</div>;
  
  const weatherIcons: Record<string, string> = {
    'Jan': '☀️', 'Feb': '☀️', 'Mar': '☀️', 'Apr': '🔥', 'May': '🔥', 'Jun': '🌧️',
    'Jul': '🌧️', 'Aug': '🌧️', 'Sep': '🌧️', 'Oct': '🌦️', 'Nov': '☀️', 'Dec': '☀️'
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <div className="animate-in fade-in duration-1000 bg-gray-50">
      <SectionBanner 
        image={data.image || "https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?q=80&w=2000"} 
        title={data.title?.[lang] || ''} 
        subtitle={data.description?.[lang] || ''} 
        lang={lang} 
      />

      <div className="container mx-auto px-4 -mt-32 relative z-20 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Geography Section */}
          <div className="md:col-span-2 bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-8 transform hover:-translate-y-2 transition-transform duration-500 text-right">
            <div className="flex items-center gap-6 justify-end">
              <h3 className="text-2xl md:text-3xl font-black text-blue-900">{lang === 'AR' ? 'جغرافيا مذهلة وطبيعة خلابة' : 'Stunning Geography & Nature'}</h3>
              <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center text-5xl">🏝️</div>
            </div>
            <p className="text-gray-600 text-base md:text-lg leading-relaxed font-bold border-r-4 border-blue-900 pr-6">{data.sections?.geography?.[lang] || ''}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {data.extraImages?.map((img, idx) => (
                  <div key={idx} className="h-48 rounded-3xl bg-gray-100 overflow-hidden shadow-lg border-4 border-white">
                    <img src={img} className="w-full h-full object-cover hover:scale-110 transition duration-700" alt=""/>
                  </div>
                ))}
                {(!data.extraImages || data.extraImages.length === 0) && (
                   <div className="col-span-full py-10 text-center text-gray-300 font-bold italic">
                     {lang === 'AR' ? 'بانتظار رفع صور المعرض...' : 'Waiting for gallery images...'}
                   </div>
                )}
            </div>
          </div>

          {/* People Section */}
          <div className="bg-red-600 text-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-red-900/20 flex flex-col justify-between transform hover:-translate-y-2 transition-transform duration-500 text-right">
            <div className="w-16 h-16 bg-white/20 rounded-3xl flex items-center justify-center text-4xl mb-8 self-end">💖</div>
            <div>
              <h3 className="text-2xl font-black mb-6">{lang === 'AR' ? 'شعب الابتسامات والضيافة' : 'People of Smiles & Hospitality'}</h3>
              <p className="text-white/90 text-base leading-relaxed font-bold">{data.sections?.people?.[lang] || ''}</p>
            </div>
          </div>

          {/* Culture Section */}
          <div className="bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500 text-right">
            <div className="w-16 h-16 bg-yellow-50 rounded-2xl flex items-center justify-center text-4xl self-end">🎭</div>
            <h3 className="text-xl font-black text-blue-900">{lang === 'AR' ? 'تراث حيّ وثقافة عريقة' : 'Living Heritage & Ancient Culture'}</h3>
            <p className="text-gray-500 leading-relaxed font-bold text-sm">{data.sections?.culture?.[lang] || ''}</p>
          </div>

          {/* Best Time to Visit Section - Detailed Monthly Breakdown */}
          <div className="bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-8 transform hover:-translate-y-2 transition-transform duration-500 text-right md:col-span-3">
             <div className="flex items-center gap-6 justify-end">
                <h3 className="text-2xl md:text-3xl font-black text-blue-900">{lang === 'AR' ? 'أفضل الأوقات للزيارة (دليل المناخ)' : 'Best Time to Visit (Climate Guide)'}</h3>
                <div className="w-20 h-20 bg-yellow-50 rounded-3xl flex items-center justify-center text-5xl">📅</div>
             </div>
             <div className="space-y-10">
                <p className="text-gray-600 text-lg leading-relaxed font-bold border-r-4 border-yellow-500 pr-6">
                   {data.sections?.bestTime?.[lang] || (lang === 'AR' ? 'الفلبين وجهة رائعة طوال العام، لكن يفضل زيارتها في موسم الجفاف.' : 'The Philippines is a year-round destination, best during the dry season.')}
                </p>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                   {months.map((month) => (
                     <div key={month} className="bg-gray-50 p-6 rounded-[2rem] border border-gray-100 flex flex-col items-center gap-3 hover:bg-yellow-50 transition-colors">
                        <span className="text-[10px] font-black text-gray-400 uppercase">{month}</span>
                        <span className="text-3xl">{weatherIcons[month]}</span>
                        <span className="text-[9px] font-black text-blue-900 text-center uppercase">
                          {month === 'Apr' || month === 'May' ? 'Peak Hot' : month === 'Jun' || month === 'Jul' || month === 'Aug' || month === 'Sep' ? 'Wet Season' : 'Best Time'}
                        </span>
                     </div>
                   ))}
                </div>

                <div className="bg-blue-900 text-white p-8 rounded-[3rem] shadow-xl">
                   <h4 className="font-black text-lg mb-4 flex items-center gap-2 justify-end">
                      <span>💡</span> {lang === 'AR' ? 'نصيحة الخبراء للمناطق المختلفة' : 'Expert Regional Tip'}
                   </h4>
                   <p className="text-white/80 text-sm font-bold leading-relaxed text-right">
                      {lang === 'AR' 
                        ? 'إذا كنت تخطط لزيارة بالاوان أو سيارجاو، يفضل التأكد من مواسم الأمطار المحلية حيث تختلف قليلاً عن مانيلا. نوفمبر إلى مايو هو الوقت الذهبي لمعظم الجزر السياحية.' 
                        : 'If visiting Palawan or Siargao, check local rainfall patterns. Nov to May is the golden window for most tourist islands.'}
                   </p>
                </div>
             </div>
          </div>

          {/* Modernity Section */}
          <div className="bg-blue-900 text-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/20 flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500 text-right md:col-span-1">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center text-4xl self-end">🏙️</div>
            <h3 className="text-xl font-black">{lang === 'AR' ? 'التطور العمراني والنهضة الحديثة' : 'Urban Development & Modern Renaissance'}</h3>
            <p className="text-white/80 leading-relaxed font-bold text-sm">{data.sections?.modernity?.[lang] || ''}</p>
          </div>

          {/* Climate Section */}
          <div className="bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500 text-right">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-4xl self-end">☀️</div>
            <h3 className="text-xl font-black text-blue-900">{lang === 'AR' ? 'المناخ الاستوائي والطقس' : 'Tropical Climate & Weather'}</h3>
            <p className="text-gray-500 leading-relaxed font-bold text-sm">{data.sections?.climate?.[lang] || ''}</p>
          </div>
          
          {/* Cuisine Section */}
          <div className="bg-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/5 border border-white flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500 text-right">
             <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center text-4xl self-end">🍲</div>
             <h3 className="text-xl font-black text-blue-900">{lang === 'AR' ? 'المطبخ الفلبيني الشهير' : 'Famous Philippine Cuisine'}</h3>
             <p className="text-gray-500 leading-relaxed font-bold text-sm">{data.sections?.cuisine?.[lang] || ''}</p>
          </div>

          {/* Tips Section */}
          <div className="bg-blue-950 text-white p-10 md:p-14 rounded-[4rem] shadow-2xl shadow-blue-900/20 flex flex-col gap-6 transform hover:-translate-y-2 transition-transform duration-500 text-right md:col-span-3">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center text-4xl self-end">💡</div>
            <h3 className="text-xl font-black">{lang === 'AR' ? 'نصائح ذكية للمسافر العربي' : 'Smart Tips for Arab Travelers'}</h3>
            <p className="text-white/80 leading-relaxed font-bold text-sm">{data.sections?.tips?.[lang] || ''}</p>
          </div>
        </div>

        <div className="mt-20 text-center space-y-8">
           <h2 className="text-3xl md:text-5xl font-black text-blue-900">{lang === 'AR' ? 'الفلبين بانتظارك...' : 'The Philippines is waiting for you...'}</h2>
           <button onClick={() => onNavigate('BOOKING')} className="bg-red-600 text-white px-12 py-5 rounded-full font-black text-xl shadow-2xl hover:scale-110 transition-transform duration-500">ابدأ رحلتك الآن</button>
        </div>
      </div>
    </div>
  );
};

// --- App Main ---

export default function App() {
  const [view, setView] = useState<ViewState>('HOME');
  const [history, setHistory] = useState<ViewState[]>(['HOME']);
  const [lang, setLang] = useState<Language>('AR');
  const [siteData, setSiteData] = useState<SiteData>(DEFAULT_SITE_DATA);
  const [userRole, setUserRole] = useState<'VISITOR' | 'ADMIN'>('VISITOR');
  const [editItem, setEditItem] = useState<any>(null);
  const [currentAdminTab, setCurrentAdminTab] = useState('bookings');
  const [isAdminSidebarOpen, setIsAdminSidebarOpen] = useState(true);
  const [portfolioData, setPortfolioData] = useState<{ imageBase64?: string }>({});
  const [bookings, setBookings] = useState<any[]>([]);
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [currentSlide, setCurrentSlide] = useState(0);

  // Confirmation state
  const [confirmation, setConfirmation] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Real-time Firestore sync
  useEffect(() => {
    const categories = ['islands', 'manilaDistricts', 'shopping', 'restaurants', 'activities', 'heroSlides'];
    const unsubscribes = categories.map(cat => {
      const q = collection(db, cat);
      return onSnapshot(q, (snapshot) => {
        const items = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
        if (items.length > 0) {
          setSiteData(prev => ({ ...prev, [cat]: items }));
        }
      });
    });

    const bookingsUnsub = onSnapshot(query(collection(db, 'bookings'), orderBy('createdAt', 'desc')), (snapshot) => {
      const bks = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
      setBookings(bks);
    });

    const customUnsub = onSnapshot(collection(db, 'customSections'), (snapshot) => {
      const sects = snapshot.docs.map(d => ({ ...d.data(), id: d.id })) as CustomSection[];
      setCustomSections(sects);
      setSiteData(prev => ({ ...prev, customSections: sects }));
    });

    const aboutPHUnsub = onSnapshot(doc(db, 'aboutPH', 'main'), (snap) => {
      if (snap.exists()) {
        const rawData = snap.data() as AboutPHContent;
        const safeData: AboutPHContent = {
          ...rawData,
          title: rawData.title || { AR: '', EN: '', PH: '' },
          description: rawData.description || { AR: '', EN: '', PH: '' },
          sections: {
            geography: rawData.sections?.geography || { AR: '', EN: '', PH: '' },
            people: rawData.sections?.people || { AR: '', EN: '', PH: '' },
            culture: rawData.sections?.culture || { AR: '', EN: '', PH: '' },
            modernity: rawData.sections?.modernity || { AR: '', EN: '', PH: '' },
            climate: rawData.sections?.climate || { AR: '', EN: '', PH: '' },
            cuisine: rawData.sections?.cuisine || { AR: '', EN: '', PH: '' },
            tips: rawData.sections?.tips || { AR: '', EN: '', PH: '' },
            bestTime: rawData.sections?.bestTime || { AR: '', EN: '', PH: '' },
          }
        };
        setSiteData(prev => ({ ...prev, aboutPH: safeData }));
      }
    });

    const portfolioUnsub = onSnapshot(doc(db, 'portfolio', 'main'), (snap) => {
      if (snap.exists()) {
        setPortfolioData(snap.data());
      }
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
      bookingsUnsub();
      customUnsub();
      aboutPHUnsub();
      portfolioUnsub();
    };
  }, []);

  // Auto-cycle Hero Slides
  useEffect(() => {
    const activeSlides = siteData.heroSlides.filter(s => !s.hidden);
    if (view === 'HOME' && activeSlides.length > 1) {
      const timer = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % activeSlides.length);
      }, 6000);
      return () => clearInterval(timer);
    }
  }, [view, siteData.heroSlides]);

  const navigateTo = (newView: ViewState) => {
    setHistory(prev => [...prev, newView]);
    setView(newView);
    setIsBookingSuccess(false);
    window.scrollTo(0, 0);
  };

  const goBack = () => {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop(); 
      const lastView = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      setView(lastView);
      window.scrollTo(0, 0);
    } else {
      setView('HOME');
    }
  };

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmation({
      isOpen: true,
      title,
      message,
      onConfirm,
    });
  };

  const submitBooking = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const bookingData = {
      id: `book-${Date.now()}`,
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      travelDate: formData.get('travelDate'),
      travelersCount: formData.get('travelers'),
      packageType: formData.get('package'),
      specialRequests: formData.get('notes'),
      status: 'قيد الانتظار',
      createdAt: new Date().toISOString(),
      adminNotes: ""
    };

    try {
      await setDoc(doc(db, 'bookings', bookingData.id), bookingData);
      setIsBookingSuccess(true);
    } catch (err) {
      alert("خطأ في إرسال الطلب");
    }
  };

  const updateBookingStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, 'bookings', id), { status });
  };

  const deleteBooking = (id: string) => {
    triggerConfirm(
      lang === 'AR' ? 'حذف طلب الحجز؟' : 'Delete Booking Request?',
      lang === 'AR' ? 'هل أنت متأكد من حذف هذا الطلب نهائياً من النظام؟' : 'Are you sure you want to permanently delete this request?',
      async () => {
        try {
          await deleteDoc(doc(db, 'bookings', id));
        } catch (err) {
          console.error(err);
        }
      }
    );
  };

  const saveToFirebase = async (data: any) => {
    try {
      if (currentAdminTab === 'aboutPH') {
        await setDoc(doc(db, 'aboutPH', 'main'), data);
      } else if (currentAdminTab === 'customSections') {
        await setDoc(doc(db, 'customSections', data.id), data);
      } else {
        await setDoc(doc(db, currentAdminTab, data.id), data);
      }
      setEditItem(null);
    } catch (err) {
      console.error(err);
      alert("Error saving data to Firestore");
    }
  };

  const deleteFromFirebase = (id: string) => {
    triggerConfirm(
      lang === 'AR' ? 'حذف العنصر نهائياً؟' : 'Delete Item Permanently?',
      lang === 'AR' ? 'سيتم مسح هذا العنصر من قاعدة البيانات ولن يمكن استعادته.' : 'This item will be removed from the database and cannot be recovered.',
      async () => {
        try {
          await deleteDoc(doc(db, currentAdminTab, id));
        } catch (err) {
          console.error(err);
        }
      }
    );
  };

  const toggleVisibility = async (item: any) => {
    try {
      await updateDoc(doc(db, currentAdminTab, item.id), { hidden: !item.hidden });
    } catch (err) {
      console.error(err);
    }
  };

  const handlePortfolioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const base64 = await convertToBase64(file);
      await setDoc(doc(db, 'portfolio', 'main'), { 
        imageBase64: base64,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      alert("تم رفع الصورة بنجاح!");
    } catch (err) {
      console.error(err);
      alert("فشل رفع الصورة");
    }
  };

  const getActive = (list: any[] = []) => list.filter(i => !i.hidden);

  const adminTabs = [
    {id: 'bookings', label: 'الطلبات 📥', icon: '📋'},
    {id: 'islands', label: 'الجزر', icon: '🏝️'}, 
    {id: 'manilaDistricts', label: 'المدن', icon: '🏙️'}, 
    {id: 'shopping', label: 'التسوق', icon: '🛍️'}, 
    {id: 'restaurants', label: 'المطاعم', icon: '🍲'}, 
    {id: 'activities', label: 'الأنشطة', icon: '🎉'}, 
    {id: 'heroSlides', label: 'العرض', icon: '📺'}, 
    {id: 'aboutPH', label: 'عن الفلبين', icon: '🇵🇭'},
    {id: 'customSections', label: 'أقسام مخصصة', icon: '➕'},
    {id: 'settings', label: 'الإعدادات', icon: '⚙️'}
  ];

  return (
    <div className={`min-h-screen ${lang === 'AR' ? "font-['Cairo']" : "font-sans"}`}>
      {view !== 'ADMIN_DASHBOARD' && (
        <nav className="sticky top-0 z-[100] bg-white/80 backdrop-blur-2xl border-b border-gray-100 shadow-sm">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <div onClick={() => navigateTo('HOME')}><PHLogo /></div>
            
            {/* Mobile Navigation Links */}
            <div className="flex lg:hidden items-center gap-2">
              <button onClick={() => setLang(lang === 'AR' ? 'EN' : 'AR')} className="bg-blue-900 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase">{lang === 'AR' ? 'EN' : 'AR'}</button>
              <button onClick={() => navigateTo('ABOUT_PH')} className={`text-[10px] font-black px-3 py-1.5 rounded-lg transition-colors ${view === 'ABOUT_PH' ? 'bg-blue-50 text-blue-900' : 'text-gray-400 hover:text-blue-900'}`}>{lang === 'AR' ? 'عن الفلبين' : 'About PH'}</button>
              <button onClick={() => navigateTo('BOOKING')} className="bg-red-600 text-white px-4 py-1.5 rounded-lg font-black text-[10px] shadow-lg active:scale-95 transition-all">احجز</button>
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-6">
              <button onClick={() => setLang(lang === 'AR' ? 'EN' : 'AR')} className="bg-blue-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase">{lang === 'AR' ? 'EN' : 'AR'}</button>
              <button onClick={() => navigateTo('HOME')} className={`text-xs font-black transition-colors ${view === 'HOME' ? 'text-blue-900' : 'text-gray-400 hover:text-blue-900'}`}>{lang === 'AR' ? 'الرئيسية' : 'Home'}</button>
              <button onClick={() => navigateTo('ABOUT_PH')} className={`text-xs font-black transition-colors ${view === 'ABOUT_PH' ? 'text-blue-900 underline underline-offset-8 decoration-4' : 'text-gray-400 hover:text-blue-900'}`}>{lang === 'AR' ? 'عن الفلبين' : 'About Philippines'}</button>
              <button onClick={() => navigateTo('ISLANDS')} className={`text-xs font-black transition-colors ${view === 'ISLANDS' ? 'text-blue-900' : 'text-gray-400 hover:text-blue-900'}`}>{lang === 'AR' ? 'الجزر' : 'Islands'}</button>
              <button onClick={() => navigateTo('VISA_INFO')} className={`text-xs font-black transition-colors ${view === 'VISA_INFO' ? 'text-blue-900' : 'text-gray-400 hover:text-blue-900'}`}>{lang === 'AR' ? 'الفيزا' : 'Visa'}</button>
              <button onClick={() => navigateTo('BOOKING')} className="bg-red-600 text-white px-6 py-3 rounded-2xl font-black text-xs shadow-xl hover:scale-105 active:scale-95 transition-all uppercase">احجز الآن</button>
              <button onClick={() => navigateTo('ADMIN_LOGIN')} className="text-[9px] font-black text-gray-300 ml-2">ADMIN</button>
            </div>
          </div>
        </nav>
      )}

      <main className={`${view === 'ADMIN_DASHBOARD' ? 'bg-gray-100 min-h-screen flex flex-col md:flex-row' : 'min-h-[70vh] pb-32'}`}>
        
        {/* --- Admin Layout Structure --- */}
        {view === 'ADMIN_DASHBOARD' && userRole === 'ADMIN' ? (
          <>
            <aside className={`${isAdminSidebarOpen ? 'w-full md:w-64' : 'w-full md:w-20'} bg-blue-950 text-white transition-all duration-300 flex flex-col z-[200] overflow-hidden sticky top-0 h-screen`}>
              <div className="p-6 flex items-center justify-between border-b border-white/10">
                {isAdminSidebarOpen && <PHLogo light />}
                <button onClick={() => setIsAdminSidebarOpen(!isAdminSidebarOpen)} className="p-2 hover:bg-white/10 rounded-xl transition">
                  {isAdminSidebarOpen ? '⬅️' : '➡️'}
                </button>
              </div>
              
              <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {adminTabs.map(tab => (
                  <button 
                    key={tab.id} 
                    onClick={() => {
                      setCurrentAdminTab(tab.id);
                      if (window.innerWidth < 768) setIsAdminSidebarOpen(false);
                    }} 
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all ${currentAdminTab === tab.id ? 'bg-white text-blue-900 shadow-xl font-black' : 'hover:bg-white/5 text-white/70 font-bold'}`}
                  >
                    <span className="text-xl">{tab.icon}</span>
                    {isAdminSidebarOpen && <span className="text-xs uppercase tracking-widest">{tab.label}</span>}
                  </button>
                ))}
              </nav>

              <div className="p-4 border-t border-white/10">
                <button 
                  onClick={() => { setUserRole('VISITOR'); navigateTo('HOME'); }} 
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl bg-red-600 text-white font-black hover:bg-red-700 transition shadow-lg`}
                >
                  <span>🚪</span>
                  {isAdminSidebarOpen && <span className="text-xs uppercase">خروج</span>}
                </button>
              </div>
            </aside>

            <div className="flex-1 flex flex-col h-screen overflow-hidden text-right">
              <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 p-6 flex justify-between items-center z-[150] sticky top-0">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-100 text-blue-900 flex items-center justify-center rounded-full font-black text-xs shadow-sm">AD</div>
                  {currentAdminTab === 'bookings' && (
                    <div className="relative hidden md:block">
                      <span className="absolute inset-y-0 right-4 flex items-center text-gray-400 text-xs">🔍</span>
                      <input 
                        type="text" 
                        placeholder="Search Bookings..." 
                        className="pr-10 pl-4 py-2 bg-gray-100 rounded-xl border-none text-[10px] font-bold focus:ring-2 focus:ring-blue-900 w-64 text-right"
                        value={bookingSearchQuery}
                        onChange={(e) => setBookingSearchQuery(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="text-xl font-black text-blue-900 uppercase">
                    {adminTabs.find(t => t.id === currentAdminTab)?.label}
                  </h2>
                  <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">Admin Dashboard Control Panel</p>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto p-4 md:p-8">
                {currentAdminTab === 'bookings' && (
                  <div className="space-y-6 max-w-6xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                       {[
                         {label: 'إجمالي الطلبات', val: bookings.length, color: 'blue'},
                         {label: 'بانتظار المراجعة', val: bookings.filter(b => b.status === 'قيد الانتظار').length, color: 'yellow'},
                         {label: 'تم التأكيد', val: bookings.filter(b => b.status === 'تم التأكيد').length, color: 'green'},
                         {label: 'الملغية', val: bookings.filter(b => b.status === 'ملغي').length, color: 'red'}
                       ].map((stat, i) => (
                         <div key={i} className={`bg-white p-6 rounded-[2.5rem] shadow-sm border-b-4 border-${stat.color}-500 flex flex-col gap-1`}>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{stat.label}</span>
                            <span className="text-3xl font-black text-blue-900">{stat.val}</span>
                         </div>
                       ))}
                    </div>

                    <div className="bg-white rounded-[3rem] shadow-xl overflow-hidden border border-gray-100">
                      <div className="p-8 border-b border-gray-50 flex justify-between items-center">
                        <div className="flex gap-2">
                           {['الكل', 'قيد الانتظار', 'تم التأكيد', 'ملغي'].map(f => (
                             <button key={f} className="px-4 py-1.5 bg-gray-50 text-[10px] font-black text-gray-400 rounded-full hover:bg-blue-900 hover:text-white transition">
                               {f}
                             </button>
                           ))}
                        </div>
                        <h3 className="font-black text-blue-900">سجل طلبات الحجز</h3>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-right">
                          <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                              <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">العميل</th>
                              <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">التواصل</th>
                              <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">الرحلة</th>
                              <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">الحالة</th>
                              <th className="p-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {bookings
                              .filter(book => 
                                (book.name || '').toLowerCase().includes(bookingSearchQuery.toLowerCase()) || 
                                (book.email || '').toLowerCase().includes(bookingSearchQuery.toLowerCase()) || 
                                (book.phone || '').includes(bookingSearchQuery)
                              )
                              .map((book) => (
                                <tr key={book.id} className="hover:bg-gray-50/50 transition group">
                                  <td className="p-6">
                                    <div className="flex flex-col">
                                      <span className="font-black text-blue-900 text-sm">{book.name}</span>
                                      <span className="text-[10px] text-gray-400 font-bold uppercase">{book.id}</span>
                                    </div>
                                  </td>
                                  <td className="p-6">
                                    <div className="flex flex-col gap-1">
                                      <span className="text-xs font-bold text-gray-600">📧 {book.email}</span>
                                      <span className="text-xs font-bold text-gray-600">📞 {book.phone}</span>
                                    </div>
                                  </td>
                                  <td className="p-6">
                                    <div className="flex flex-col gap-1">
                                      <span className="text-xs font-black text-blue-800">📅 {book.travelDate}</span>
                                      <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded-lg text-[9px] font-black inline-block w-fit uppercase">{book.packageType}</span>
                                    </div>
                                  </td>
                                  <td className="p-6">
                                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black ${
                                      book.status === 'قيد الانتظار' ? 'bg-yellow-100 text-yellow-700' : 
                                      book.status === 'تم التأكيد' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                    }`}>
                                      {book.status}
                                    </span>
                                  </td>
                                  <td className="p-6">
                                    <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-all">
                                      <button onClick={() => updateBookingStatus(book.id, 'تم التأكيد')} className="w-8 h-8 bg-green-50 text-green-600 rounded-lg flex items-center justify-center hover:bg-green-600 hover:text-white transition">✅</button>
                                      <button onClick={() => updateBookingStatus(book.id, 'ملغي')} className="w-8 h-8 bg-red-50 text-red-600 rounded-lg flex items-center justify-center hover:bg-red-600 hover:text-white transition">❌</button>
                                      <button onClick={() => deleteBooking(book.id)} className="w-8 h-8 bg-gray-100 text-gray-600 rounded-lg flex items-center justify-center hover:bg-gray-600 hover:text-white transition">🗑️</button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {currentAdminTab === 'customSections' && (
                  <div className="space-y-8 max-w-6xl mx-auto">
                    <div className="flex justify-between items-center">
                      <button 
                        onClick={() => setEditItem({ id: `section-${Date.now()}`, title: { AR: '', EN: '', PH: '' }, description: { AR: '', EN: '', PH: '' }, items: [], hidden: false })} 
                        className="bg-blue-900 text-white px-8 py-3 rounded-2xl font-black text-xs shadow-xl hover:scale-105 transition"
                      >
                        + إضافة قسم جديد
                      </button>
                      <div>
                        <h3 className="text-xl font-black text-blue-900">الأقسام والقوائم المخصصة</h3>
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Manage Dynamic Home Content</p>
                      </div>
                    </div>

                    <div className="grid gap-8">
                      {customSections.map(section => (
                        <div key={section.id} className="bg-white p-8 rounded-[3.5rem] shadow-xl border border-gray-100 relative group overflow-hidden text-right">
                          <div className="absolute top-0 right-0 w-2 h-full bg-blue-900"></div>
                          <div className="flex justify-between items-start mb-10">
                            <div className="flex gap-2">
                              <button 
                                onClick={() => {
                                  const newItemName = prompt("اسم العنصر الجديد:");
                                  if (!newItemName) return;
                                  const newItem: CustomItem = { 
                                    id: `item-${Date.now()}`, 
                                    name: { AR: newItemName, EN: newItemName, PH: '' }, 
                                    description: { AR: '', EN: '', PH: '' }, 
                                    images: ['https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?q=80&w=1200'], 
                                    hidden: false 
                                  };
                                  saveToFirebase({ ...section, items: [...(section.items || []), newItem] });
                                }}
                                className="bg-blue-100 text-blue-900 px-4 py-2 rounded-xl text-[10px] font-black hover:bg-blue-200 transition"
                              >
                                + إضافة عنصر
                              </button>
                              <button onClick={() => setEditItem(section)} className="p-3 bg-gray-50 text-blue-600 rounded-xl hover:bg-blue-50 transition shadow-sm">✏️</button>
                              <button 
                                onClick={() => triggerConfirm(
                                  lang === 'AR' ? 'حذف القسم بالكامل؟' : 'Delete Entire Section?',
                                  lang === 'AR' ? 'سيتم حذف القسم وكافة العناصر المدرجة تحته نهائياً.' : 'This will permanently delete the section and all its items.',
                                  () => deleteFromFirebase(section.id)
                                )} 
                                className="p-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-50 transition shadow-sm"
                              >
                                🗑️
                              </button>
                            </div>
                            <div className="flex-1 text-right">
                              <h4 className="text-xl font-black text-blue-900 uppercase tracking-widest">{section.title[lang] || 'تصنيف جديد'}</h4>
                              <p className="text-[10px] text-gray-400 font-bold mt-1 max-w-xl">{section.description[lang]}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {section.items?.map((item, idx) => (
                              <div key={item.id} className="bg-gray-50 p-5 rounded-[2.5rem] border border-gray-100 flex flex-col gap-4 group/item relative overflow-hidden transition-all hover:bg-white hover:shadow-lg">
                                <div className="h-32 rounded-3xl overflow-hidden relative">
                                  <img src={item.images[0]} className="w-full h-full object-cover" alt="" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/item:opacity-100 transition flex items-center justify-center gap-2">
                                     <button className="p-2 bg-white rounded-full shadow-lg text-xs" title="Edit">✏️</button>
                                     <button 
                                      onClick={() => triggerConfirm(
                                        lang === 'AR' ? 'حذف العنصر؟' : 'Delete Item?',
                                        lang === 'AR' ? 'هل أنت متأكد من حذف هذا العنصر من القائمة؟' : 'Are you sure you want to delete this item from the list?',
                                        () => {
                                          const updatedItems = section.items.filter(i => i.id !== item.id);
                                          saveToFirebase({ ...section, items: updatedItems });
                                        }
                                      )}
                                      className="p-2 bg-white rounded-full shadow-lg text-xs text-red-600" title="Delete"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs font-black text-blue-900 truncate">{item.name[lang]}</p>
                                  <p className="text-[9px] text-gray-400 font-bold line-clamp-2 mt-1">{item.description[lang]}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {currentAdminTab === 'aboutPH' && (
                   <div className="max-w-5xl mx-auto py-6">
                      <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl border border-gray-100 space-y-12 text-right">
                         <div className="text-right">
                            <h3 className="text-2xl font-black text-blue-900">إدارة محتوى "عن الفلبين" بالكامل</h3>
                            <p className="text-xs text-gray-400 font-bold uppercase mt-1">Detailed Content Control & Extra Images</p>
                         </div>

                         {siteData.aboutPH && (
                           <div className="space-y-12">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-2 text-right">
                                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">العنوان الرئيسي (AR)</label>
                                   <input value={siteData.aboutPH.title?.AR || ''} onChange={e => setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, title: {...siteData.aboutPH!.title, AR: e.target.value}}})} className="w-full p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-900 font-bold text-sm text-right shadow-inner" />
                                </div>
                                <div className="space-y-2 text-left">
                                   <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Main Title (EN)</label>
                                   <input value={siteData.aboutPH.title?.EN || ''} onChange={e => setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, title: {...siteData.aboutPH!.title, EN: e.target.value}}})} className="w-full p-4 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-blue-900 font-bold text-sm text-left shadow-inner" />
                                </div>
                             </div>

                             <div className="p-8 bg-blue-50/50 rounded-[3rem] border border-blue-100 flex flex-col md:flex-row items-center gap-8 justify-end">
                                <div className="flex-1 space-y-4 text-right order-2 md:order-1">
                                   <p className="text-[10px] font-black text-blue-900 uppercase">Banner Hero Image (Main)</p>
                                   <input type="file" className="hidden" id="about-ph-hero" onChange={async e => {
                                      const file = e.target.files?.[0];
                                      if(file) {
                                         const base64 = await convertToBase64(file);
                                         setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, image: base64}});
                                      }
                                   }} />
                                   <label htmlFor="about-ph-hero" className="bg-blue-900 text-white px-10 py-3 rounded-2xl font-black text-xs cursor-pointer inline-block shadow-lg hover:bg-blue-800 transition-all">Change Banner Image</label>
                                </div>
                                <img src={siteData.aboutPH.image} className="w-full md:w-64 h-40 rounded-3xl object-cover border-4 border-white shadow-xl order-1 md:order-2" alt="" />
                             </div>

                             <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                {Object.keys(siteData.aboutPH.sections).map((secKey) => (
                                  <div key={secKey} className="bg-gray-50/50 p-8 rounded-[2.5rem] border border-gray-100 space-y-4">
                                     <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-[0.2em]">{secKey} Content</h4>
                                     <div className="space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase">عربي</label>
                                        <textarea 
                                          value={(siteData.aboutPH!.sections as any)[secKey].AR} 
                                          onChange={e => {
                                            const updated = {...siteData.aboutPH!.sections};
                                            (updated as any)[secKey].AR = e.target.value;
                                            setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, sections: updated}});
                                          }}
                                          className="w-full p-4 bg-white rounded-xl text-xs font-bold h-32 text-right shadow-sm outline-none focus:ring-2 focus:ring-blue-900"
                                        />
                                     </div>
                                     <div className="space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase text-left block">English</label>
                                        <textarea 
                                          value={(siteData.aboutPH!.sections as any)[secKey].EN} 
                                          onChange={e => {
                                            const updated = {...siteData.aboutPH!.sections};
                                            (updated as any)[secKey].EN = e.target.value;
                                            setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, sections: updated}});
                                          }}
                                          className="w-full p-4 bg-white rounded-xl text-xs font-bold h-32 text-left shadow-sm outline-none focus:ring-2 focus:ring-blue-900"
                                        />
                                     </div>
                                  </div>
                                ))}
                             </div>

                             <div className="bg-white p-8 rounded-[3rem] shadow-inner border border-gray-50 space-y-6">
                                <div className="flex justify-between items-center">
                                   <input type="file" className="hidden" id="about-extra-upload" onChange={async e => {
                                      const file = e.target.files?.[0];
                                      if(file) {
                                         const base64 = await convertToBase64(file);
                                         const current = siteData.aboutPH!.extraImages || [];
                                         setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, extraImages: [...current, base64]}});
                                      }
                                   }} />
                                   <label htmlFor="about-extra-upload" className="bg-blue-900 text-white px-6 py-2 rounded-xl text-[10px] font-black cursor-pointer shadow-lg hover:bg-red-600 transition">+ Add Gallery Image</label>
                                   <h4 className="text-sm font-black text-blue-900 uppercase">Extra Gallery (Nature & Geography)</h4>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                   {siteData.aboutPH.extraImages?.map((img, idx) => (
                                     <div key={idx} className="relative group/gal rounded-2xl overflow-hidden aspect-square border-2 border-gray-100 shadow-sm">
                                        <img src={img} className="w-full h-full object-cover" alt="" />
                                        <button 
                                          onClick={() => triggerConfirm(
                                            lang === 'AR' ? 'حذف هذه الصورة؟' : 'Delete this image?',
                                            lang === 'AR' ? 'هل أنت متأكد من حذف هذه الصورة من معرض الصور الإضافي؟' : 'Are you sure you want to remove this image from the extra gallery?',
                                            () => {
                                              const filtered = siteData.aboutPH!.extraImages?.filter((_, i) => i !== idx);
                                              setSiteData({...siteData, aboutPH: {...siteData.aboutPH!, extraImages: filtered}});
                                            }
                                          )}
                                          className="absolute inset-0 bg-red-600/60 opacity-0 group-hover/gal:opacity-100 transition flex items-center justify-center text-white text-xs font-black"
                                        >
                                          Delete
                                        </button>
                                     </div>
                                   ))}
                                </div>
                             </div>

                             <button onClick={() => saveToFirebase(siteData.aboutPH)} className="w-full bg-green-600 text-white py-6 rounded-[2.5rem] font-black text-xl shadow-2xl hover:scale-[1.01] active:scale-95 transition-all">
                               حفظ كافة بيانات "عن الفلبين" 💾
                             </button>
                           </div>
                         )}
                      </div>
                   </div>
                )}

                {currentAdminTab === 'settings' && (
                  <div className="max-w-2xl mx-auto py-10 space-y-8">
                    <div className="bg-white p-10 rounded-[3rem] shadow-xl border border-gray-100 text-center">
                      <div className="w-20 h-20 bg-blue-50 text-blue-900 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-6">⚙️</div>
                      <h3 className="text-xl font-black text-blue-900">إعدادات الحساب والمنصة</h3>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2 mb-10">System Configuration & Profile</p>
                      
                      <div className="space-y-4 text-right">
                        <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100 flex justify-between items-center">
                          <button onClick={handlePortfolioUpload} className="bg-blue-900 text-white px-6 py-2 rounded-xl text-[10px] font-black">رفع صورة</button>
                          <div className="flex flex-col">
                            <span className="font-black text-sm">صورة الملف التعريفي</span>
                            <span className="text-[9px] text-gray-400">تظهر في الشاشة الرئيسية (Portfolio)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {!['bookings', 'customSections', 'aboutPH', 'settings'].includes(currentAdminTab) && (
                  <div className="space-y-6 max-w-6xl mx-auto">
                    <div className="flex justify-between items-center mb-10">
                      <button onClick={() => setEditItem({})} className="bg-green-600 text-white px-10 py-3 rounded-2xl font-black text-xs shadow-xl hover:scale-105 transition">+ إضافة جديد</button>
                      <div className="text-right">
                        <h3 className="text-xl font-black text-blue-900 uppercase">قائمة {adminTabs.find(t => t.id === currentAdminTab)?.label}</h3>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Active Database Entries</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 text-right">
                      {((siteData as any)[currentAdminTab] || []).map((item: any) => (
                        <div key={item.id} className={`bg-white rounded-[3rem] overflow-hidden shadow-xl transition-all border border-gray-100 group flex flex-col h-full ${item.hidden ? 'opacity-60 grayscale' : ''}`}>
                          <div className="h-56 relative overflow-hidden">
                            <img src={currentAdminTab === 'heroSlides' ? item.image : item.images?.[0]} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="" />
                            <div className="absolute top-4 right-4 flex gap-2">
                               <button onClick={() => toggleVisibility(item)} className={`p-2 rounded-xl backdrop-blur-md shadow-lg transition ${item.hidden ? 'bg-black/50 text-white' : 'bg-white/80 text-blue-900'}`}>
                                 {item.hidden ? '👁️‍' : '👁️'}
                               </button>
                            </div>
                          </div>
                          <div className="p-8 flex flex-col flex-grow text-right">
                             <div className="mb-4">
                                <h4 className="font-black text-blue-900 text-lg">{currentAdminTab === 'heroSlides' ? item.title?.[lang] || '' : item.name?.[lang] || ''}</h4>
                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{item.id}</span>
                             </div>
                             <p className="text-xs text-gray-500 font-bold line-clamp-3 mb-8 flex-grow">
                                {currentAdminTab === 'heroSlides' ? item.subtitle?.[lang] : item.description?.[lang]}
                             </p>
                             <div className="flex gap-2">
                               <button onClick={() => setEditItem(item)} className="flex-1 bg-blue-50 text-blue-900 py-3 rounded-2xl font-black text-[10px] uppercase hover:bg-blue-900 hover:text-white transition">✏️ تعديل</button>
                               <button onClick={() => deleteFromFirebase(item.id)} className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center hover:bg-red-600 hover:text-white transition">🗑️</button>
                             </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          /* --- Standard Visitor Layout --- */
          <>
            {view !== 'HOME' && (
              <div className="container mx-auto px-4 pt-8">
                <button 
                  onClick={goBack}
                  className={`flex items-center gap-3 px-6 py-3 bg-white shadow-lg rounded-2xl border border-gray-100 text-blue-900 font-black text-sm hover:scale-105 active:scale-95 transition-all ${lang === 'AR' ? 'flex-row' : 'flex-row-reverse'}`}
                >
                  <span>{lang === 'AR' ? 'العودة للخلف' : 'Back'}</span>
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    width="20" height="20" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="3" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    className={lang === 'AR' ? '' : 'rotate-180'}
                  >
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                </button>
              </div>
            )}

            {view === 'HOME' && (
              <div className="animate-in fade-in duration-1000">
                <section className="h-[75vh] relative overflow-hidden bg-blue-950">
                  {siteData.heroSlides.filter(s => !s.hidden).map((slide, index) => (
                    <div 
                      key={slide.id}
                      className={`absolute inset-0 transition-all duration-1000 ease-in-out flex items-center justify-center ${index === currentSlide ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-110 z-0'}`}
                    >
                      <img src={slide.image} className="absolute inset-0 w-full h-full object-cover opacity-60" alt="" />
                      <div className="absolute inset-0 bg-gradient-to-t from-blue-950/80 via-transparent to-blue-950/40"></div>
                      <div className="relative z-20 text-center text-white px-4 max-w-4xl mx-auto">
                        <h1 className="text-4xl md:text-6xl font-black mb-6 animate-in zoom-in duration-1000 leading-tight drop-shadow-2xl">
                          {slide.title?.[lang] || ''}
                        </h1>
                        <p className="text-lg md:text-2xl font-bold mb-10 opacity-90 animate-in fade-in slide-in-from-bottom duration-1000 delay-300 max-w-2xl mx-auto drop-shadow-lg">
                          {slide.subtitle?.[lang] || ''}
                        </p>
                        <button 
                          onClick={() => navigateTo('BOOKING')} 
                          className="bg-red-600 px-12 py-5 rounded-full font-black text-xl shadow-2xl hover:scale-110 active:scale-95 transition-all animate-bounce"
                        >
                          ابدأ رحلتك الآن
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 flex gap-4">
                    {siteData.heroSlides.filter(s => !s.hidden).map((_, i) => (
                      <button 
                        key={i} 
                        onClick={() => setCurrentSlide(i)}
                        className={`transition-all duration-500 rounded-full h-3 ${i === currentSlide ? 'bg-white w-12 shadow-lg' : 'bg-white/30 w-3 hover:bg-white/60'}`}
                      />
                    ))}
                  </div>

                  <button 
                    onClick={() => setCurrentSlide(prev => (prev - 1 + siteData.heroSlides.filter(s => !s.hidden).length) % siteData.heroSlides.filter(s => !s.hidden).length)}
                    className="absolute left-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white hover:text-blue-900 transition-all hidden md:flex"
                  >
                    ❮
                  </button>
                  <button 
                    onClick={() => setCurrentSlide(prev => (prev + 1) % siteData.heroSlides.filter(s => !s.hidden).length)}
                    className="absolute right-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white hover:text-blue-900 transition-all hidden md:flex"
                  >
                    ❯
                  </button>
                </section>
                
                <div className="container mx-auto px-4 py-16 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                  <button onClick={() => navigateTo('ISLANDS')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🏝️</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase">استكشف الجزر</span>
                  </button>
                  <button onClick={() => navigateTo('MANILA')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-100 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🏙️</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase">أحياء مانيلا</span>
                  </button>
                  <button onClick={() => navigateTo('RESTAURANTS')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🍲</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase">مطاعم عربية</span>
                  </button>
                  <button onClick={() => navigateTo('ACTIVITIES')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🎉</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase">الفعاليات</span>
                  </button>
                  <button onClick={() => navigateTo('SHOPPING')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🛍️</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase">التسوق</span>
                  </button>
                  <button onClick={() => navigateTo('VISA_INFO')} className="bg-white p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-gray-50 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🛂</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase">دليل الفيزا</span>
                  </button>
                  <button onClick={() => navigateTo('ABOUT_PH')} className="bg-blue-50 p-6 rounded-[2rem] shadow-lg text-center hover:shadow-xl transition-all border border-blue-100 flex flex-col items-center gap-2 transform hover:-translate-y-2">
                    <span className="text-3xl">🇵🇭</span>
                    <span className="text-[9px] font-black text-blue-900 uppercase font-black">عن الفلبين</span>
                  </button>
                </div>

                {customSections.length > 0 && (
                  <CustomSectionsHome sections={customSections} lang={lang} />
                )}

                {portfolioData.imageBase64 && (
                  <div className="container mx-auto px-4 py-16 text-center">
                    <h3 className="text-xl font-black text-blue-900 mb-6 uppercase tracking-widest">صورة الملف التعريفي</h3>
                    <div className="max-w-4xl mx-auto rounded-[3.5rem] overflow-hidden shadow-2xl border-8 border-white group relative">
                      <img src={portfolioData.imageBase64} className="w-full h-auto object-cover group-hover:scale-105 transition duration-1000" alt="Portfolio Main" />
                      <div className="absolute inset-0 bg-gradient-to-t from-blue-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-10">
                         <span className="bg-white/20 backdrop-blur-md text-white px-8 py-3 rounded-full font-black text-sm uppercase tracking-widest">مرحباً بك في مابوهاي</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {view === 'BOOKING' && (
              <div className="container mx-auto px-4 py-12 animate-in slide-in-from-bottom duration-500">
                {isBookingSuccess ? (
                  <div className="max-w-2xl mx-auto text-center py-20 text-right">
                    <span className="text-8xl mb-8 block animate-bounce">✅</span>
                    <h2 className="text-3xl font-black text-blue-900 mb-4">تم إرسال طلبك بنجاح!</h2>
                    <p className="text-gray-500 mb-10 text-base">سيتواصل معك مستشار مابوهاي عبر الواتساب قريباً لمراجعة برنامجك السياحي.</p>
                    <button onClick={() => navigateTo('HOME')} className="bg-blue-900 text-white px-12 py-4 rounded-2xl font-black shadow-xl">العودة للرئيسية</button>
                  </div>
                ) : (
                  <div className="max-w-3xl mx-auto bg-white rounded-[3.5rem] shadow-2xl overflow-hidden border border-gray-100">
                    <div className="p-10 bg-blue-900 text-white text-center">
                      <h2 className="text-2xl font-black mb-2">احجز برنامجك السياحي</h2>
                      <p className="opacity-80 text-sm">املأ البيانات التالية وسنتكفل بالباقي</p>
                    </div>
                    <form onSubmit={submitBooking} className="p-10 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <input name="name" placeholder="الاسم الكامل" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition text-right" />
                        <input name="phone" placeholder="رقم الجوال (واتساب)" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition text-right" />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <input name="email" type="email" placeholder="البريد الإلكتروني" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition text-right" />
                        <input name="travelDate" type="date" required className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition text-right" />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <select name="travelers" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition text-right">
                          <option value="1">مسافر واحد</option>
                          <option value="2">مسافرين (2)</option>
                          <option value="3+">عائلة (3 أو أكثر)</option>
                        </select>
                        <select name="package" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border focus:border-blue-900 transition text-right">
                          <option value="islands">جولة الجزر</option>
                          <option value="manila">جولة مانيلا</option>
                          <option value="adventure">مغامرات شاملة</option>
                          <option value="custom">برنامج مخصص</option>
                        </select>
                      </div>
                      <textarea name="notes" placeholder="هل لديك أي ملاحظات أو طلبات خاصة؟" className="w-full p-4 bg-gray-50 rounded-2xl h-32 outline-none border focus:border-blue-900 transition text-right" />
                      <button type="submit" className="w-full bg-red-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl hover:scale-105 transition-all uppercase">إرسال الطلب الآن</button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {view === 'ABOUT_PH' && <AboutPHView data={siteData.aboutPH} lang={lang} onNavigate={navigateTo} />}

            {(['ISLANDS', 'MANILA', 'SHOPPING', 'RESTAURANTS', 'ACTIVITIES'] as ViewState[]).includes(view) && view !== 'HOME' && (
              <div className="container mx-auto px-4 py-12 animate-in fade-in duration-700">
                <SectionBanner 
                  image={view === 'ISLANDS' ? "https://images.unsplash.com/photo-1516690561799-46d8f74f9abf?q=80&w=2000" : "https://images.unsplash.com/photo-1512411993201-94943f721d37?q=80&w=2000"} 
                  title={view === 'ISLANDS' ? "أجمل جزر الفلبين" : siteData.translations[`nav${view.charAt(0) + view.slice(1).toLowerCase()}`]?.[lang] || view} 
                  subtitle="استمتع بسحر الفلبين" 
                  lang={lang} 
                />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                  {getActive((siteData as any)[view === 'ISLANDS' ? 'islands' : view === 'MANILA' ? 'manilaDistricts' : view.toLowerCase()]).map((item: Attraction) => (
                    <div key={item.id} className="bg-white rounded-[3rem] overflow-hidden shadow-xl hover:shadow-2xl transition group flex flex-col h-full border border-gray-100">
                      <div className="h-64 relative overflow-hidden">
                        <img src={item.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" alt="" />
                        {item.halal && <span className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-[10px] font-black shadow-lg">HALAL</span>}
                      </div>
                      <div className={`p-8 flex flex-col flex-grow text-right`}>
                        <h3 className="text-lg font-black text-blue-900 mb-4">{item.name?.[lang] || ''}</h3>
                        <p className="text-gray-500 text-sm mb-6 leading-relaxed line-clamp-3 flex-grow font-bold">{item.description?.[lang] || ''}</p>
                        <button onClick={() => navigateTo('BOOKING')} className="w-full bg-blue-900 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-red-600 transition uppercase text-xs tracking-widest">إضافة إلى البرنامج</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {view === 'VISA_INFO' && <VisaInfoView lang={lang} onBook={() => navigateTo('BOOKING')} />}

            {view === 'ADMIN_LOGIN' && (
              <div className="max-w-md mx-auto py-32 px-4 animate-in slide-in-from-bottom duration-500">
                <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-gray-100">
                  <h2 className="text-2xl font-black text-blue-900 mb-8 text-center uppercase tracking-widest">دخول الإدارة</h2>
                  <form onSubmit={e => { e.preventDefault(); setUserRole('ADMIN'); navigateTo('ADMIN_DASHBOARD'); }} className="space-y-4">
                    <input placeholder="البريد الإلكتروني" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-transparent focus:border-blue-900 text-right" required />
                    <input type="password" placeholder="كلمة المرور" className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-transparent focus:border-blue-900 text-right" required />
                    <button type="submit" className="w-full bg-blue-900 text-white py-4 rounded-2xl font-black shadow-xl hover:bg-blue-950 transition-all uppercase tracking-widest text-xs">دخول كمدير</button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <PlanningBar lang={lang} onAction={() => navigateTo('BOOKING')} isVisible={view !== 'ADMIN_DASHBOARD' && view !== 'ADMIN_LOGIN' && view !== 'BOOKING'} />

      {editItem && (
        <AdminItemModal 
          item={Object.keys(editItem).length > 0 ? editItem : null} 
          category={currentAdminTab} 
          lang={lang} 
          onSave={saveToFirebase} 
          onClose={() => setEditItem(null)} 
        />
      )}

      <ConfirmationModal
        isOpen={confirmation.isOpen}
        title={confirmation.title}
        message={confirmation.message}
        onConfirm={confirmation.onConfirm}
        onCancel={() => setConfirmation({ ...confirmation, isOpen: false })}
        lang={lang}
      />
    </div>
  );
}
