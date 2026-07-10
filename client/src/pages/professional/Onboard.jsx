import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Sparkles, FileText, Upload, CheckCircle2, ChevronRight, AlertCircle } from 'lucide-react';

const ProfessionalOnboard = () => {
  const { user, updateProfessionalStatus } = useAuth();
  const navigate = useNavigate();

  // Master lists
  const [categories, setCategories] = useState([]);
  const [wards, setWards] = useState([]);

  // Form states
  const [bio, setBio] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedWards, setSelectedWards] = useState([]);
  const [files, setFiles] = useState([]);

  // UI States
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch Categories and Wards on load
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        const [catsRes, wardsRes] = await Promise.all([
          api.get('/categories'),
          api.get('/wards')
        ]);
        setCategories(catsRes.data);
        setWards(wardsRes.data);
      } catch (err) {
        setError('Failed to fetch initial configuration master data.');
      } finally {
        setFetching(false);
      }
    };

    fetchMasterData();
  }, []);

  const handleCategoryChange = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleWardChange = (wardId) => {
    setSelectedWards((prev) =>
      prev.includes(wardId) ? prev.filter((id) => id !== wardId) : [...prev, wardId]
    );
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validations
    if (selectedCategories.length === 0) {
      setError('Please select at least one service category.');
      return;
    }
    if (selectedWards.length === 0) {
      setError('Please select at least one operating ward.');
      return;
    }
    if (files.length === 0) {
      setError('Please upload at least one identification or certification document.');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('bio', bio);
      formData.append('hourlyRate', hourlyRate);
      formData.append('categories', JSON.stringify(selectedCategories));
      formData.append('wards', JSON.stringify(selectedWards));
      
      files.forEach((file) => {
        formData.append('documents', file);
      });

      const response = await api.post('/professionals/onboard', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const { professional } = response.data;
      
      // Update local storage user context with professional profile details
      updateProfessionalStatus(professional.id, professional.verificationStatus);
      
      setSuccess('Profile submitted successfully! Redirecting...');
      
      setTimeout(() => {
        navigate('/professional/dashboard');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to complete onboarding. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-400 text-sm">Fetching service regions and categories...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto z-10 relative">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-xs font-semibold text-indigo-300 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Professional Verification Portal
          </div>
          <h1 className="text-3xl font-display font-extrabold text-white sm:text-4xl">
            Professional Onboarding
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            Tell us about your skills, set your rates, and upload documents to get verified.
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/5">
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="bg-red-900/30 border border-red-500/30 text-red-200 px-4 py-3 rounded-xl flex items-start gap-3 text-sm">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="bg-emerald-950/30 border border-emerald-500/30 text-emerald-200 px-4 py-3 rounded-xl flex items-start gap-3 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {/* Bio */}
            <div>
              <label htmlFor="bio" className="block text-sm font-semibold text-gray-200">
                Professional Bio
              </label>
              <p className="text-xs text-gray-500 mt-0.5 mb-2">
                Describe your experience, expertise, and what sets you apart. Min 10 chars.
              </p>
              <textarea
                id="bio"
                rows={4}
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="glass-input block w-full p-4 rounded-xl text-sm placeholder-gray-500"
                placeholder="I am an experienced plumber with 5 years of work history in Kathmandu, specializing in pipeline cleaning, leaking taps, and modern bathroom setups..."
              />
            </div>

            {/* Pricing */}
            <div className="w-full sm:w-1/2">
              <label htmlFor="hourlyRate" className="block text-sm font-semibold text-gray-200">
                Hourly Rate (NPR)
              </label>
              <p className="text-xs text-gray-500 mt-0.5 mb-2">
                Set a transparent hourly labor charge.
              </p>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-gray-500 text-sm">Rs.</span>
                </div>
                <input
                  id="hourlyRate"
                  type="number"
                  required
                  min="50"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="glass-input block w-full pl-12 pr-4 py-3 rounded-xl text-sm placeholder-gray-500"
                  placeholder="e.g. 500"
                />
              </div>
            </div>

            {/* Service Categories */}
            <div>
              <label className="block text-sm font-semibold text-gray-200 mb-1">
                Select Service Categories
              </label>
              <p className="text-xs text-gray-500 mb-3">
                Choose the services you are certified/capable to perform.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                      selectedCategories.includes(cat.id)
                        ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-md shadow-indigo-500/5'
                        : 'border-white/5 bg-[#121824]/50 text-gray-400 hover:border-white/10 hover:text-gray-300'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-xs text-gray-200">{cat.name}</div>
                      <div className="text-[10px] text-gray-500 mt-0.5 line-clamp-1">{cat.description}</div>
                    </div>
                    {selectedCategories.includes(cat.id) && (
                      <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 ml-3" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Operating Wards */}
            <div>
              <label className="block text-sm font-semibold text-gray-200 mb-1">
                Ward Coverage Selection
              </label>
              <p className="text-xs text-gray-500 mb-3">
                Select the municipal wards in Kathmandu you are available to travel to.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-2">
                {wards.map((w) => (
                  <button
                    type="button"
                    key={w.id}
                    onClick={() => handleWardChange(w.id)}
                    className={`flex items-center justify-between p-3 rounded-lg border text-left text-xs transition-all ${
                      selectedWards.includes(w.id)
                        ? 'border-indigo-500 bg-indigo-500/10 text-white'
                        : 'border-white/5 bg-[#121824]/40 text-gray-400 hover:border-white/10'
                    }`}
                  >
                    <span>Ward {w.wardNumber} - {w.wardName}</span>
                    {selectedWards.includes(w.id) && (
                      <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 ml-1.5" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Verification Documents */}
            <div>
              <label className="block text-sm font-semibold text-gray-200 mb-1">
                Upload Verification Documents
              </label>
              <p className="text-xs text-gray-500 mb-3">
                Please upload clear copies of your Citizenship ID, Trade License, or Skill Certificates (PDF/JPG/PNG).
              </p>
              <div className="border border-dashed border-white/10 hover:border-indigo-500/50 transition-colors bg-[#121824]/40 rounded-2xl p-6 text-center cursor-pointer relative group">
                <input
                  type="file"
                  multiple
                  required
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  accept=".pdf,.png,.jpg,.jpeg"
                />
                <Upload className="w-8 h-8 text-gray-500 group-hover:text-indigo-400 transition-colors mx-auto mb-2" />
                <span className="block text-xs text-gray-300 font-medium">
                  {files.length > 0
                    ? `${files.length} document(s) selected`
                    : 'Click or drag files here to upload'}
                </span>
                <span className="block text-[10px] text-gray-600 mt-1">
                  Supported formats: PDF, JPG, PNG (Max 5MB each)
                </span>
              </div>

              {/* Uploaded Files List Preview */}
              {files.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {files.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 bg-[#121824]/80 rounded-lg text-xs text-gray-400"
                    >
                      <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span className="truncate flex-grow">{file.name}</span>
                      <span className="text-[10px] text-gray-600 shrink-0">
                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="pt-4 border-t border-white/5">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-[#0b0f19] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/35"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    Submit Application
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalOnboard;
