const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://sstkhglvwhcioryyyxnx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_fFRKDi9cTLaTscbrmZbWcA_piTx0HAd';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function test() {
  console.log('Testing bookings table columns with snake_case...');

  const booking = {
    booking_id: 'BVG-TEST2',
    status: 'pending',
    final_cost: null,
    payment_status: 'pending',
    payment_id: null,
    rating: null,
    review: null,
    service_type: 'garage',
    partner_id: null, // let's see if partner_id works or needs to be a valid user UUID
    customer_id: null,
    problem_description: 'Test booking'
  };

  try {
    const { data, error } = await supabase.from('bookings').insert(booking).select();
    if (error) {
      console.log('Insert failed:', error.message);
      console.log('Error details:', error);
    } else {
      console.log('Insert succeeded! Row:', data[0]);
    }
  } catch (e) {
    console.log('Exception:', e);
  }
}

test();
