import React from 'react';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline';

const StatsCard = ({ title, value, icon: Icon, trend, loading = false, className = '' }) => {
  if (loading) {
    return (
      <div className={`card animate-pulse ${className}`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="h-4 bg-gray-700 rounded w-24 mb-2"></div>
            <div className="h-8 bg-gray-700 rounded w-32"></div>
          </div>
          <div className="w-12 h-12 bg-gray-700 rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`card hover:bg-gray-800/70 transition-all duration-200 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-gray-400 text-sm font-medium mb-1">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          
          {trend && (
            <div className="flex items-center mt-2">
              {trend.isPositive ? (
                <ArrowTrendingUpIcon className="w-4 h-4 text-green-400 mr-1" />
              ) : (
                <ArrowTrendingDownIcon className="w-4 h-4 text-red-400 mr-1" />
              )}
              <span className={`text-sm font-medium ${
                trend.isPositive ? 'text-green-400' : 'text-red-400'
              }`}>
                {trend.value}%
              </span>
              <span className="text-gray-400 text-sm ml-1">vs last period</span>
            </div>
          )}
        </div>
        
        {Icon && (
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-lg flex items-center justify-center">
            <Icon className="w-6 h-6 text-purple-400" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;