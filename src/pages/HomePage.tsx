import { Typography, Button, Stack, Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';

const HomePage = () => {
  const navigate = useNavigate();
  return (
    <Box sx={{ textAlign: 'center', py: 8 }}>
      <Typography variant="h3" sx={{ fontWeight: 700 }} gutterBottom>
        KYC eInvoice Hub
      </Typography>
      <Typography variant="h6" sx={{ color: 'text.secondary', mb: 6 }}>
        Centralized platform for KYC management and e-Invoice processing
      </Typography>
      <Stack direction="row" spacing={3} sx={{ justifyContent: 'center' }}>
        <Button
          variant="contained" size="large" startIcon={<PeopleAltIcon />}
          onClick={() => navigate('/employees')}
        >
          Manage Employees
        </Button>
        <Button
          variant="outlined" size="large" startIcon={<ReceiptLongIcon />}
          disabled
        >
          eInvoices (Coming Soon)
        </Button>
      </Stack>
    </Box>
  );
};

export default HomePage;
