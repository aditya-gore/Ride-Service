const { getUserById } = require('./userClient');
const { sendEmail } = require('./emailSender');
const { handle } = require('./notificationService');

jest.mock('./userClient');
jest.mock('./emailSender');

describe('notificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sendEmail.mockResolvedValue(undefined);
  });

  describe('handle', () => {
    it('sends rider and driver emails for ride_matched', async () => {
      getUserById
        .mockResolvedValueOnce({ id: 'r1', email: 'rider@test.com' })
        .mockResolvedValueOnce({ id: 'd1', email: 'driver@test.com' });
      await handle({
        type: 'ride_matched',
        rideId: 'ride1',
        riderId: 'r1',
        driverId: 'd1',
        fareAmount: 20,
        pickup: { lat: 0, lng: 0 },
        dropoff: { lat: 1, lng: 1 },
      });
      expect(getUserById).toHaveBeenCalledWith('r1');
      expect(getUserById).toHaveBeenCalledWith('d1');
      expect(sendEmail).toHaveBeenCalledTimes(2);
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'rider@test.com' }));
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'driver@test.com' }));
    });

    it('sends emails for ride_accepted', async () => {
      getUserById
        .mockResolvedValueOnce({ id: 'r1', email: 'r@test.com' })
        .mockResolvedValueOnce({ id: 'd1', email: 'd@test.com' });
      await handle({
        type: 'ride_accepted',
        rideId: 'ride1',
        riderId: 'r1',
        driverId: 'd1',
        pickup: { lat: 0, lng: 0 },
        dropoff: { lat: 1, lng: 1 },
      });
      expect(sendEmail).toHaveBeenCalledTimes(2);
    });

    it('sends emails for ride_completed', async () => {
      getUserById
        .mockResolvedValueOnce({ id: 'r1', email: 'r@test.com' })
        .mockResolvedValueOnce({ id: 'd1', email: 'd@test.com' });
      await handle({
        type: 'ride_completed',
        rideId: 'ride1',
        riderId: 'r1',
        driverId: 'd1',
        fareAmount: 25,
        pickup: { lat: 0, lng: 0 },
        dropoff: { lat: 1, lng: 1 },
      });
      expect(sendEmail).toHaveBeenCalledTimes(2);
    });

    it('skips sending when user has no email', async () => {
      getUserById
        .mockResolvedValueOnce({ id: 'r1', email: null })
        .mockResolvedValueOnce({ id: 'd1', email: 'd@test.com' });
      await handle({
        type: 'ride_matched',
        rideId: 'ride1',
        riderId: 'r1',
        driverId: 'd1',
      });
      expect(sendEmail).toHaveBeenCalledTimes(1);
      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'd@test.com' }));
    });

    it('handles unknown type without throwing', async () => {
      await handle({ type: 'unknown_event', foo: 'bar' });
      expect(getUserById).not.toHaveBeenCalled();
      expect(sendEmail).not.toHaveBeenCalled();
    });
  });
});
