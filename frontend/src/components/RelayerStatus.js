import React from 'react';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ExclamationTriangleIcon,
  CpuChipIcon,
  ShieldCheckIcon,
  BoltIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';

const RelayerStatus = ({ servicesStatus, loading = false }) => {
  if (loading || !servicesStatus) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Relayer Services</h3>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-3 p-3 bg-gray-800/30 rounded-lg">
                <div className="w-8 h-8 bg-gray-700 rounded-lg"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-1/3"></div>
                  <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                </div>
                <div className="w-4 h-4 bg-gray-700 rounded-full"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const getServiceIcon = (serviceName) => {
    switch (serviceName) {
      case 'helius':
        return ShieldCheckIcon;
      case 'octane':
        return BoltIcon;
      case 'jito':
        return SparklesIcon;
      default:
        return CpuChipIcon;
    }
  };

  const getServiceColor = (serviceName) => {
    switch (serviceName) {
      case 'helius':
        return 'from-purple-500 to-violet-500';
      case 'octane':
        return 'from-blue-500 to-cyan-500';
      case 'jito':
        return 'from-green-500 to-emerald-500';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusIcon = (healthy) => {
    if (healthy) {
      return <CheckCircleIcon className="w-5 h-5 text-green-400" />;
    }
    return <XCircleIcon className="w-5 h-5 text-red-400" />;
  };

  const getOverallStatusColor = (status) => {
    switch (status) {
      case 'operational':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'degraded':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'down':
        return 'text-red-400 bg-red-400/10 border-red-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Relayer Services</h3>
        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getOverallStatusColor(servicesStatus.overall)}`}>
          {servicesStatus.overall}
        </div>
      </div>

      <div className="space-y-3">
        {Object.entries(servicesStatus.services).map(([serviceName, service]) => {
          const Icon = getServiceIcon(serviceName);
          
          return (
            <div
              key={serviceName}
              className="flex items-center space-x-3 p-3 bg-gray-800/30 rounded-lg border border-gray-700/50 hover:bg-gray-800/50 transition-colors"
            >
              {/* Service Icon */}
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${getServiceColor(serviceName)} flex items-center justify-center`}>
                <Icon className="w-4 h-4 text-white" />
              </div>

              {/* Service Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <h4 className="text-white font-medium capitalize">{serviceName}</h4>
                  {getStatusIcon(service.healthy)}
                </div>
                
                <div className="text-xs text-gray-400 space-y-1">
                  <div className="flex flex-wrap gap-1">
                    {service.features.slice(0, 2).map((feature, index) => (
                      <span
                        key={index}
                        className="px-2 py-0.5 bg-gray-700/50 rounded text-xs"
                      >
                        {feature}
                      </span>
                    ))}
                    {service.features.length > 2 && (
                      <span className="px-2 py-0.5 bg-gray-700/50 rounded text-xs">
                        +{service.features.length - 2} more
                      </span>
                    )}
                  </div>
                  <p className="text-gray-500">{service.fees}</p>
                </div>
              </div>

              {/* Status Indicator */}
              <div className="flex-shrink-0">
                <div className={`w-3 h-3 rounded-full ${service.healthy ? 'bg-green-400' : 'bg-red-400'} ${service.healthy ? 'animate-pulse' : ''}`}></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recommendations */}
      {servicesStatus.recommendations && servicesStatus.recommendations.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-700/50">
          <h4 className="text-sm font-medium text-white mb-3 flex items-center">
            <SparklesIcon className="w-4 h-4 text-purple-400 mr-2" />
            Recommendations
          </h4>
          
          <div className="space-y-2">
            {servicesStatus.recommendations.slice(0, 2).map((rec, index) => (
              <div key={index} className="text-sm">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-purple-400 font-medium capitalize">{rec.service}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-300">{rec.useCase}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rec.benefits.slice(0, 2).map((benefit, i) => (
                    <span key={i} className="text-xs text-gray-400">
                      ✓ {benefit}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="mt-6 pt-4 border-t border-gray-700/50">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-white">
              {Object.values(servicesStatus.services).filter(s => s.healthy).length}
            </p>
            <p className="text-xs text-gray-400">Services Online</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {Object.keys(servicesStatus.services).length}
            </p>
            <p className="text-xs text-gray-400">Total Services</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RelayerStatus;