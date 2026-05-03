import React from 'react'

export default function Modal({ isOpen, onClose, title, message, type = 'info', onConfirm, showCancel = false }) {
  if (!isOpen) return null

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm()
    }
    onClose()
  }

  const handleCancel = () => {
    onClose()
  }

  const getButtonClass = () => {
    if (type === 'error') return 'bg-red-600 hover:bg-red-700'
    if (type === 'success') return 'bg-green-600 hover:bg-green-700'
    return 'bg-blue-600 hover:bg-blue-700'
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded border border-gray-300 max-w-md w-full p-5">
        <h3 className={`text-lg font-bold mb-3 ${type === 'error' ? 'text-red-700' : type === 'success' ? 'text-green-700' : 'text-gray-800'}`}>
          {title}
        </h3>
        <p className="text-gray-700 mb-4">{message}</p>
        <div className="flex gap-2 justify-end">
          {showCancel && (
            <button
              onClick={handleCancel}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 font-medium"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleConfirm}
            className={`px-4 py-2 ${getButtonClass()} text-white rounded font-medium`}
          >
            {showCancel ? 'Confirm' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  )
}

