import React from 'react'
import { PricingTable } from '@clerk/clerk-react'

const Plan = () => {
  return (
    <div className='max-w-2xl mx-auto z-20 my-30'>
      <div className='text-center'>
        <h1 className="text-center text-4xl font-bold text-gray-900 mb-20">
        Choose Your Plan
      </h1>
      </div>
      <div className='mt-14 max-sm:mx-9 '>
         <PricingTable /> 
      </div>
    </div>
  )
}

export default Plan