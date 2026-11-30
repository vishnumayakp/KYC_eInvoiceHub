import { useEffect } from 'react';

export const usePageTitle = (title: string): void => {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${title} | SupplierKYC Connect`;
    return () => {
      document.title = prevTitle;
    };
  }, [title]);
};

export default usePageTitle;
