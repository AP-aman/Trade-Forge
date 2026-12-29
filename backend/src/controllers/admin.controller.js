const adminService = require('../services/admin.service');

const getUsers = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await adminService.listUsersWithWallets(query);

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await adminService.getPlatformStats();

    return res.status(200).json({
      success: true,
      data: stats,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const resetWallet = async (req, res, next) => {
  try {
    const { id } = req.validated?.params || req.params;
    const result = await adminService.resetUserPaperAccount(
      id,
      req.user.userId
    );

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getUsers,
  getStats,
  resetWallet,
};
