import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building, MapPin, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GlowButton } from '../components/ui/GlowButton';
import { AnimatedBackground } from '../components/ui/AnimatedBackground';

export function WorkshopEditProfile() {
  const navigate = useNavigate();
  const { user, updateProfile, isAuthenticated } = useAuth();

  // Redirect if not logged in or not a workshop account
  useEffect(() => {
    if (!isAuthenticated || !user || user.accountType !== 'workshop') {
      navigate('/login');
    }
  }, [isAuthenticated, user, navigate]);

  const [form, setForm] = useState({
    workshopName: user?.workshopName || '',
    ownerName: user?.name || '',
    mobile: '', // will be fetched from token payload if stored
    email: user?.email || '',
    address: user?.workshopAddress || '',
    city: '',
    state: '',
    pinCode: '',
    workshopType: '',
    specialization: '',
    yearEstablished: '',
    gstNumber: '',
    regNumber: '',
    website: '',
    altContact: '',
    logo: null as File | null,
    description: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const workshopTypes = [
    'Fabrication',
    'Assembly',
    'CNC Machining',
    'Tooling',
    'Finishing',
    'Other',
  ];

  const label = (text: string, required = false) => (
    <label className="block text-sm font-medium mb-1">
      {text}
      {required && <span className="text-red-600 ml-0.5">*</span>}
    </label>
  );

  const inputClass =
    'w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:border-darkGrey bg-beige text-darkGrey';

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const required = [
      'workshopName',
      'ownerName',
      'mobile',
      'email',
      'address',
      'city',
      'state',
      'pinCode',
      'workshopType',
      'specialization',
      'yearEstablished',
    ];
    required.forEach((field) => {
      if (!form[field as keyof typeof form]) {
        newErrors[field] = 'This field is required';
      }
    });
    if (form.mobile && !/^\d{10}$/.test(form.mobile)) {
      newErrors.mobile = 'Enter a valid 10‑digit Indian mobile number';
    }
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      newErrors.email = 'Enter a valid email address';
    }
    if (form.pinCode && !/^\d{6}$/.test(form.pinCode)) {
      newErrors.pinCode = 'PIN Code must be exactly 6 digits';
    }
    if (form.gstNumber && !/^[0-9A-Z]{15}$/.test(form.gstNumber)) {
      newErrors.gstNumber = 'GST Number must be 15 alphanumeric characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'logo') {
      const files = (e.target as HTMLInputElement).files;
      if (files && files[0]) {
        setForm((prev) => ({ ...prev, logo: files[0] }));
        return;
      }
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const payload: any = {
      workshopName: form.workshopName,
      name: form.ownerName,
      email: form.email,
      workshopAddress: form.address,
      gstin: form.gstNumber || undefined,
      website: form.website || undefined,
      altContact: form.altContact || undefined,
      description: form.description || undefined,
      extra: {
        city: form.city,
        state: form.state,
        pinCode: form.pinCode,
        workshopType: form.workshopType,
        specialization: form.specialization,
        yearEstablished: form.yearEstablished,
        registrationNumber: form.regNumber,
        mobile: form.mobile,
      },
    };
    let result;
    if (form.logo) {
      const fd = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined) fd.append(k, typeof v === 'object' ? JSON.stringify(v) : (v as string));
      });
      fd.append('logo', form.logo);
      try {
        const resp = await fetch('/api/auth', {
          method: 'PUT', // Assuming backend accepts PUT for profile update
          body: fd,
        });
        const data = await resp.json();
        result = { success: resp.ok, error: data.error } as any;
      } catch (err) {
        result = { success: false, error: (err as Error).message } as any;
      }
    } else {
      result = await updateProfile(payload);
    }
    if (result.success) {
      navigate('/workshop/dashboard');
    } else {
      setErrors({ submit: result.error || 'Update failed' });
    }
  };

  return (
    <div className="min-h-screen bg-beige flex items-center justify-center p-4">
      <AnimatedBackground />
      <form className="bg-white rounded-lg shadow-lg max-w-2xl w-full p-6" onSubmit={handleSubmit} noValidate>
        <h2 className="text-2xl font-bold mb-4 text-darkGrey text-center">Edit Workshop Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Workshop / Business Name */}
          <div>
            {label('Workshop / Business Name', true)}
            <input type="text" name="workshopName" className={inputClass} value={form.workshopName} onChange={handleChange} />
            {errors.workshopName && <p className="text-red-600 text-sm mt-1">{errors.workshopName}</p>}
          </div>
          {/* Owner Full Name */}
          <div>
            {label('Workshop Owner Full Name', true)}
            <input type="text" name="ownerName" className={inputClass} value={form.ownerName} onChange={handleChange} />
            {errors.ownerName && <p className="text-red-600 text-sm mt-1">{errors.ownerName}</p>}
          </div>
          {/* Mobile Number */}
          <div>
            {label('Mobile Number', true)}
            <input type="tel" name="mobile" className={inputClass} value={form.mobile} onChange={handleChange} />
            {errors.mobile && <p className="text-red-600 text-sm mt-1">{errors.mobile}</p>}
          </div>
          {/* Email */}
          <div>
            {label('Email Address', true)}
            <input type="email" name="email" className={inputClass} value={form.email} onChange={handleChange} />
            {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
          </div>
          {/* Workshop Address */}
          <div className="md:col-span-2">
            {label('Workshop Address', true)}
            <input type="text" name="address" className={inputClass} value={form.address} onChange={handleChange} />
            {errors.address && <p className="text-red-600 text-sm mt-1">{errors.address}</p>}
          </div>
          {/* City */}
          <div>
            {label('City', true)}
            <input type="text" name="city" className={inputClass} value={form.city} onChange={handleChange} />
            {errors.city && <p className="text-red-600 text-sm mt-1">{errors.city}</p>}
          </div>
          {/* State */}
          <div>
            {label('State', true)}
            <input type="text" name="state" className={inputClass} value={form.state} onChange={handleChange} />
            {errors.state && <p className="text-red-600 text-sm mt-1">{errors.state}</p>}
          </div>
          {/* PIN Code */}
          <div>
            {label('PIN Code', true)}
            <input type="text" name="pinCode" className={inputClass} value={form.pinCode} onChange={handleChange} />
            {errors.pinCode && <p className="text-red-600 text-sm mt-1">{errors.pinCode}</p>}
          </div>
          {/* Workshop Type */}
          <div>
            {label('Workshop Type', true)}
            <select name="workshopType" className={inputClass} value={form.workshopType} onChange={handleChange}>
              <option value="">Select type</option>
              {workshopTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.workshopType && <p className="text-red-600 text-sm mt-1">{errors.workshopType}</p>}
          </div>
          {/* Specialization */}
          <div>
            {label('Manufacturing Services / Specialization', true)}
            <input type="text" name="specialization" className={inputClass} value={form.specialization} onChange={handleChange} />
            {errors.specialization && <p className="text-red-600 text-sm mt-1">{errors.specialization}</p>}
          </div>
          {/* Year Established */}
          <div>
            {label('Year of Establishment', true)}
            <input type="number" name="yearEstablished" className={inputClass} value={form.yearEstablished} onChange={handleChange} />
            {errors.yearEstablished && <p className="text-red-600 text-sm mt-1">{errors.yearEstablished}</p>}
          </div>
        </div>
        {/* Optional fields */}
        <h3 className="text-lg font-semibold mt-6 mb-2 text-darkGrey">Optional Business Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            {label('GST Number')}
            <input type="text" name="gstNumber" className={inputClass} value={form.gstNumber} onChange={handleChange} />
            {errors.gstNumber && <p className="text-red-600 text-sm mt-1">{errors.gstNumber}</p>}
          </div>
          <div>
            {label('Business Registration Number')}
            <input type="text" name="regNumber" className={inputClass} value={form.regNumber} onChange={handleChange} />
          </div>
          <div>
            {label('Workshop Website')}
            <input type="url" name="website" className={inputClass} value={form.website} onChange={handleChange} />
          </div>
          <div>
            {label('Alternative Contact Number')}
            <input type="tel" name="altContact" className={inputClass} value={form.altContact} onChange={handleChange} />
          </div>
          <div className="md:col-span-2">
            {label('Workshop Logo')}
            <input type="file" name="logo" accept="image/*" onChange={handleChange} className="mt-1" />
          </div>
          <div className="md:col-span-2">
            {label('Business Description')}
            <textarea name="description" rows={4} className={inputClass} value={form.description} onChange={handleChange} />
          </div>
        </div>
        {errors.submit && <p className="text-red-600 mt-4">{errors.submit}</p>}
        <button type="submit" className="mt-6 w-full bg-darkGrey text-beige py-2 rounded-md hover:bg-gray-800 transition">
          Save Changes
        </button>
      </form>
    </div>
  );
}
