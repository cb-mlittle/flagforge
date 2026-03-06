import { Environment, FeatureFlag } from './types';

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

export const api = {
  getEnvironments: async () => {
    const response = await fetch(`${apiUrl}/api/environments`, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    const environments: Environment[] = await response.json();
    return environments;
  },
  addEnvironment: async (env: Environment) => {
    const response = await fetch(`${apiUrl}/api/environments`, {
      body: JSON.stringify(env),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    const environment: Environment = await response.json();
    return environment;
  },
  updateEnvironment: async (oldLabel: string, env: Environment) => {
    const response = await fetch(`${apiUrl}/api/environments/${encodeURIComponent(oldLabel)}`, {
      body: JSON.stringify(env),
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    const environment: Environment = await response.json();
    return environment;
  },
  deleteEnvironment: async (label: string) => {
    await fetch(`${apiUrl}/api/environments/${encodeURIComponent(label)}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    });
  },
  getFlags: async (envLabel: string) => {
    const response = await fetch(`${apiUrl}/api/flags/${encodeURIComponent(envLabel)}`);
    const flags: FeatureFlag[] = await response.json();
    return flags;
  },
  addFlag: async (envLabel: string, flag: FeatureFlag) => {
    const response = await fetch(`${apiUrl}/api/flags/${encodeURIComponent(envLabel)}`, {
      body: JSON.stringify(flag),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    const newFlag: FeatureFlag = await response.json();
    return newFlag;
  },
  updateFlag: async (envLabel: string, flag: FeatureFlag) => {
    const response = await fetch(`${apiUrl}/api/flags/${encodeURIComponent(envLabel)}/${flag.id}`, {
      body: JSON.stringify(flag),
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    const updatedFlag: FeatureFlag = await response.json();
    return updatedFlag;
  },
  deleteFlag: async (envLabel: string, flagId: number) => {
    await fetch(`${apiUrl}/api/flags/${encodeURIComponent(envLabel)}/${flagId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
};
