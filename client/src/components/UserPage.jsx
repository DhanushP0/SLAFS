import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Modal from './Modal'

const API_URL = 'http://localhost:4000'
const CATEGORIES = ['Electronics', 'Clothing', 'Accessories', 'Books', 'Documents', 'Keys', 'Other']

export default function UserPage({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('my-lost')
  const [myLostItems, setMyLostItems] = useState([])
  const [subscribedFoundItems, setSubscribedFoundItems] = useState([])
  const [allFoundItems, setAllFoundItems] = useState([])
  const [userSubscriptions, setUserSubscriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showReportForm, setShowReportForm] = useState(false)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false)
  const [selectedCategories, setSelectedCategories] = useState([])
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info', showCancel: false, onConfirm: null })
  const [formData, setFormData] = useState({
    itemName: '',
    category: 'Electronics',
    location: '',
    description: '',
    photoUrl: ''
  })

  // Fetch user subscriptions on load
  useEffect(() => {
    const fetchSubscriptions = async () => {
      try {
        const res = await axios.get(`${API_URL}/subscriptions/${user.srn}`)
        const categories = res.data?.categories || []
        setUserSubscriptions(categories)
        setSelectedCategories(categories)
      } catch (err) {
        console.error('Failed to fetch subscriptions:', err)
        setUserSubscriptions([])
        setSelectedCategories([])
      }
    }
    fetchSubscriptions()
  }, [user.srn])

  // Fetch user's lost items
  useEffect(() => {
    const fetchMyLostItems = async () => {
      try {
        setLoading(true)
        const res = await axios.get(`${API_URL}/items/user/${user.srn}`)
        setMyLostItems(res.data)
        setError(null)
      } catch (err) {
        setError('Failed to fetch your lost items')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (activeTab === 'my-lost') {
      fetchMyLostItems()
    }
  }, [activeTab, user.srn])

  // Fetch subscribed found items
  useEffect(() => {
    const fetchSubscribedFoundItems = async () => {
      try {
        setLoading(true)
        let subscriptions = userSubscriptions
        if (!subscriptions || subscriptions.length === 0) {
          try {
            const subRes = await axios.get(`${API_URL}/subscriptions/${user.srn}`)
            subscriptions = subRes.data?.categories || []
            setUserSubscriptions(subscriptions)
          } catch (subErr) {
            console.error('Failed to fetch subscriptions:', subErr)
            subscriptions = []
          }
        }
        
        const res = await axios.get(`${API_URL}/items/found`)
        const allFoundItems = Array.isArray(res.data) ? res.data : []
        
        const filtered = (subscriptions && subscriptions.length > 0)
          ? allFoundItems.filter(item => subscriptions.includes(item.category))
          : []
        
        setSubscribedFoundItems(filtered)
        setError(null)
      } catch (err) {
        setError('Failed to fetch subscribed items')
        console.error('Error fetching subscribed items:', err)
        setSubscribedFoundItems([])
      } finally {
        setLoading(false)
      }
    }

    if (activeTab === 'subscribed-items') {
      fetchSubscribedFoundItems()
    }
  }, [activeTab, userSubscriptions, user.srn])

  // Fetch all found items
  useEffect(() => {
    const fetchAllFoundItems = async () => {
      try {
        setLoading(true)
        const res = await axios.get(`${API_URL}/items/found`)
        setAllFoundItems(res.data)
        setError(null)
      } catch (err) {
        setError('Failed to fetch found items')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (activeTab === 'all-items') {
      fetchAllFoundItems()
    }
  }, [activeTab])

  // Handle photo upload
  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result)
        setFormData({ ...formData, photoUrl: reader.result })
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle subscription toggle
  const handleCategoryToggle = (category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  // Save subscriptions
  const handleSaveSubscriptions = async () => {
    try {
      await axios.post(`${API_URL}/subscriptions`, {
        srn: user.srn,
        categories: selectedCategories
      })
      setUserSubscriptions(selectedCategories)
      setShowSubscriptionModal(false)
      setModal({ isOpen: true, title: 'Success', message: 'Subscriptions updated successfully!', type: 'success' })
    } catch (err) {
      setModal({ isOpen: true, title: 'Error', message: 'Failed to save subscriptions', type: 'error' })
      console.error(err)
    }
  }

  // Handle report form submission
  const handleReportLostItem = async (e) => {
    e.preventDefault()
    try {
      const newItem = {
        ...formData,
        reportedBy: user.srn,
        type: 'lost'
      }
      const res = await axios.post(`${API_URL}/items/create`, newItem)
      setMyLostItems([res.data.item, ...myLostItems])
      setFormData({ itemName: '', category: 'Electronics', location: '', description: '', photoUrl: '' })
      setPhotoPreview(null)
      setShowReportForm(false)
      setModal({ isOpen: true, title: 'Success', message: 'Lost item reported successfully!', type: 'success' })
    } catch (err) {
      setModal({ isOpen: true, title: 'Error', message: 'Failed to report lost item', type: 'error' })
      console.error(err)
    }
  }

  // Claim an item
  const handleClaimItem = async (id) => {
    setModal({
      isOpen: true,
      title: 'Confirm Claim',
      message: 'Confirm that you want to claim this item?',
      type: 'info',
      showCancel: true,
      onConfirm: async () => {
        try {
          await axios.post(`${API_URL}/claims/create`, { itemId: id, claimedBy: user.srn, itemType: 'found' })
          setSubscribedFoundItems(subscribedFoundItems.map(item =>
            item._id === id ? { ...item, status: 'claimed', claimedBy: user.srn } : item
          ))
          setAllFoundItems(allFoundItems.map(item =>
            item._id === id ? { ...item, status: 'claimed', claimedBy: user.srn } : item
          ))
          setModal({ isOpen: true, title: 'Success', message: 'Item claimed successfully!', type: 'success' })
        } catch (err) {
          setModal({ isOpen: true, title: 'Error', message: 'Failed to claim item', type: 'error' })
          console.error(err)
        }
      }
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        showCancel={modal.showCancel}
        onConfirm={modal.onConfirm}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="bg-white rounded border border-gray-300 p-4 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                User Dashboard
              </h1>
              <p className="text-gray-600 mt-1 text-sm">Manage your lost items and browse found items</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowSubscriptionModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
              >
                Subscriptions ({userSubscriptions.length})
              </button>
              <div className="px-3 py-2 bg-gray-100 rounded text-gray-700 text-sm">
                {user.srn}
              </div>
              <button
                onClick={onLogout}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-300 rounded">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Subscription Modal */}
        {showSubscriptionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded border border-gray-300 max-w-md w-full p-5">
              <h2 className="text-xl font-bold mb-2 text-gray-800">
                Manage Subscriptions
              </h2>
              <p className="text-gray-600 mb-4 text-sm">Select categories to receive notifications</p>

              <div className="space-y-3 mb-6 max-h-64 overflow-y-auto">
                {CATEGORIES.map(category => (
                  <label key={category} className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category)}
                      onChange={() => handleCategoryToggle(category)}
                      className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    />
                    <span className="ml-3 text-gray-700 font-medium">{category}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleSaveSubscriptions}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowSubscriptionModal(false)
                    setSelectedCategories(userSubscriptions)
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded border border-gray-300 mb-4 overflow-hidden">
          <div className="flex gap-1 p-1 bg-gray-100">
            <button
              onClick={() => setActiveTab('my-lost')}
              className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                activeTab === 'my-lost'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              My Lost Items ({myLostItems.length})
            </button>
            <button
              onClick={() => setActiveTab('subscribed-items')}
              className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                activeTab === 'subscribed-items'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              Subscribed ({subscribedFoundItems.length})
            </button>
            <button
              onClick={() => setActiveTab('all-items')}
              className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                activeTab === 'all-items'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Found Items
            </button>
          </div>
        </div>

        {/* My Lost Items Tab */}
        {activeTab === 'my-lost' && (
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <h2 className="text-xl font-bold text-gray-800">My Lost Items</h2>
              <button
                onClick={() => setShowReportForm(!showReportForm)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium text-sm"
              >
                {showReportForm ? 'Cancel' : '+ Report Lost Item'}
              </button>
            </div>

            {showReportForm && (
              <div className="mb-6 p-4 bg-white rounded border border-gray-300">
                <h3 className="text-lg font-bold mb-4 text-gray-800">Report a Lost Item</h3>
                <form onSubmit={handleReportLostItem} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">Item Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.itemName}
                      onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                      placeholder="e.g., Black Wallet, Blue Jacket"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1 text-gray-700">Category *</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                      >
                        {CATEGORIES.map(cat => <option key={cat}>{cat}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1 text-gray-700">Location Lost *</label>
                      <input
                        type="text"
                        required
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                        placeholder="e.g., Library, Cafeteria"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                      rows="3"
                      placeholder="Additional details about the item..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">Photo of Item</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                    />
                    {photoPreview && (
                      <div className="mt-3">
                        <img src={photoPreview} alt="Preview" className="max-w-xs rounded border border-gray-300" />
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                  >
                    Report Lost Item
                  </button>
                </form>
              </div>
            )}

            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading...</p>
              </div>
            ) : myLostItems.length === 0 ? (
              <div className="text-center py-12 bg-white rounded border border-gray-300">
                <p className="text-gray-500">You haven't reported any lost items</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {myLostItems.map(item => (
                  <div key={item._id} className="bg-white rounded border border-gray-300 p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{item.itemName}</h3>
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                            {item.category}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs text-white ${
                            item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {item.photoUrl && (
                      <div className="mb-3">
                        <img src={item.photoUrl} alt={item.itemName} className="w-full h-40 object-cover rounded border border-gray-300" />
                      </div>
                    )}
                    
                    <div className="space-y-1 mb-3 text-sm text-gray-600">
                      <div>Location: {item.location}</div>
                      {item.description && (
                        <p>{item.description}</p>
                      )}
                    </div>
                    
                    {item.claimedBy && (
                      <div className="mt-3 p-2 bg-green-50 border border-green-300 rounded text-sm text-green-700">
                        Claimed by {item.claimedBy}
                      </div>
                    )}
                    
                    <p className="text-xs text-gray-400 mt-3">Reported: {new Date(item.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Subscribed Found Items Tab */}
        {activeTab === 'subscribed-items' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Subscribed Found Items</h2>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading...</p>
              </div>
            ) : subscribedFoundItems.length === 0 ? (
              <div className="text-center py-12 bg-white rounded border border-gray-300">
                <p className="text-gray-500 mb-2">
                  {userSubscriptions.length === 0
                    ? "Subscribe to categories to see matching found items"
                    : "No found items match your subscribed categories"}
                </p>
                {userSubscriptions.length > 0 && (
                  <p className="text-sm text-gray-400 mt-2">
                    Subscribed to: {userSubscriptions.join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {subscribedFoundItems.map(item => (
                  <div key={item._id} className={`bg-white rounded border border-gray-300 p-4 ${item.status === 'claimed' ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">{item.itemName}</h3>
                        <div className="flex flex-wrap gap-2 mb-3">
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                            {item.category}
                          </span>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold text-white ${
                            item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {item.photoUrl && (
                      <div className="mb-4">
                        <img src={item.photoUrl} alt={item.itemName} className="w-full h-48 object-cover rounded-xl border-2 border-gray-200" />
                      </div>
                    )}
                    
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="font-semibold">Location</span>
                        <span>{item.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="font-semibold">Reported By</span>
                        <span>{item.reportedBy}</span>
                      </div>
                      {item.description && (
                        <p className="text-gray-600">{item.description}</p>
                      )}
                    </div>
                    
                    <p className="text-xs text-gray-400 mb-3">Found: {new Date(item.createdAt).toLocaleString()}</p>
                    {item.status === 'open' && (
                      <button
                        onClick={() => handleClaimItem(item._id)}
                        className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                      >
                        Claim Item
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* All Found Items Tab */}
        {activeTab === 'all-items' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">All Found Items</h2>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading...</p>
              </div>
            ) : allFoundItems.length === 0 ? (
              <div className="text-center py-12 bg-white rounded border border-gray-300">
                <p className="text-gray-500">No found items yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {allFoundItems.map(item => (
                  <div key={item._id} className={`bg-white rounded border border-gray-300 p-4 ${item.status === 'claimed' ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{item.itemName}</h3>
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                            {item.category}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs text-white ${
                            item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {item.photoUrl && (
                      <div className="mb-3">
                        <img src={item.photoUrl} alt={item.itemName} className="w-full h-40 object-cover rounded border border-gray-300" />
                      </div>
                    )}
                    
                    <div className="space-y-1 mb-3 text-sm text-gray-600">
                      <div>Location: {item.location}</div>
                      <div>Reported by: {item.reportedBy}</div>
                      {item.description && (
                        <p>{item.description}</p>
                      )}
                    </div>
                    
                    <p className="text-xs text-gray-400 mb-3">Found: {new Date(item.createdAt).toLocaleString()}</p>
                    {item.status === 'open' && (
                      <button
                        onClick={() => handleClaimItem(item._id)}
                        className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                      >
                        Claim Item
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
