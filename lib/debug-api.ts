// Debug utility for API calls
export const debugAPI = {
  logRequest: (endpoint: string, data: any) => {
    console.log(`🪔 API Request to ${endpoint}:`, {
      phoneNumber: data.phoneNumber,
      countryCode: data.countryCode,
      fullPayload: data
    })
  },
  
  logResponse: (endpoint: string, response: any) => {
    console.log(`🙏 API Response from ${endpoint}:`, response)
  },
  
  logError: (endpoint: string, error: any) => {
    console.error(`❌ API Error from ${endpoint}:`, {
      status: error.response?.status,
      message: error.response?.data?.message,
      data: error.response?.data
    })
  }
}
