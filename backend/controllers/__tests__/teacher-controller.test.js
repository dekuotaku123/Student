const bcrypt = require('bcrypt');
const {
    teacherRegister,
    teacherLogIn,
    getTeachers,
    getTeacherDetail,
    updateTeacherSubject,
    deleteTeacher,
    deleteTeachers,
    deleteTeachersByClass,
    teacherAttendance
} = require('../teacher-controller');
const Teacher = require('../../models/teacherSchema');
const Subject = require('../../models/subjectSchema');

jest.mock('bcrypt');
jest.mock('../../models/teacherSchema');
jest.mock('../../models/subjectSchema');

describe('Teacher Controller', () => {
    let req, res;

    beforeEach(() => {
        req = { body: {}, params: {} };
        res = {
            send: jest.fn(),
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
        jest.clearAllMocks();
    });

    describe('teacherRegister', () => {
        it('should successfully register a teacher', async () => {
            req.body = {
                name: 'Alice',
                email: 'alice@school.com',
                password: 'pass',
                role: 'Teacher',
                school: 'school1',
                teachSubject: 'sub1',
                teachSclass: 'class1'
            };
            bcrypt.genSalt.mockResolvedValue('salt');
            bcrypt.hash.mockResolvedValue('hashedPass');
            Teacher.findOne.mockResolvedValue(null);
            const saveMock = jest.fn().mockResolvedValue({
                _id: 't1',
                name: 'Alice',
                email: 'alice@school.com',
                password: 'hashedPass'
            });
            Teacher.mockImplementation(() => ({
                save: saveMock
            }));
            Subject.findByIdAndUpdate.mockResolvedValue({});

            await teacherRegister(req, res);

            expect(bcrypt.hash).toHaveBeenCalledWith('pass', 'salt');
            expect(Teacher.findOne).toHaveBeenCalledWith({ email: 'alice@school.com' });
            expect(Subject.findByIdAndUpdate).toHaveBeenCalledWith('sub1', { teacher: 't1' });
            expect(res.send).toHaveBeenCalledWith(expect.objectContaining({
                _id: 't1',
                password: undefined
            }));
        });

        it('should return email already exists message if email is taken', async () => {
            req.body = { email: 'alice@school.com', password: 'pass' };
            bcrypt.genSalt.mockResolvedValue('salt');
            bcrypt.hash.mockResolvedValue('hashedPass');
            Teacher.findOne.mockResolvedValue({ _id: 'existing' });

            await teacherRegister(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: 'Email already exists' });
        });

        it('should handle errors with status 500', async () => {
            req.body = { email: 'alice@school.com' };
            bcrypt.genSalt.mockRejectedValue(new Error('fail'));

            await teacherRegister(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('teacherLogIn', () => {
        it('should login teacher successfully with valid credentials', async () => {
            req.body = { email: 'alice@school.com', password: 'pass' };
            const mockPopulate = jest.fn().mockReturnThis();
            const mockTeacher = {
                _id: 't1',
                password: 'hashedPass',
                populate: mockPopulate
            };
            Teacher.findOne.mockResolvedValue(mockTeacher);
            bcrypt.compare.mockResolvedValue(true);

            await teacherLogIn(req, res);

            expect(bcrypt.compare).toHaveBeenCalledWith('pass', 'hashedPass');
            expect(res.send).toHaveBeenCalledWith(mockTeacher);
        });

        it('should return invalid password message on password mismatch', async () => {
            req.body = { email: 'alice@school.com', password: 'wrong' };
            const mockTeacher = { password: 'hashedPass' };
            Teacher.findOne.mockResolvedValue(mockTeacher);
            bcrypt.compare.mockResolvedValue(false);

            await teacherLogIn(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "Invalid password" });
        });

        it('should return teacher not found message if email does not exist', async () => {
            req.body = { email: 'none@school.com' };
            Teacher.findOne.mockResolvedValue(null);

            await teacherLogIn(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "Teacher not found" });
        });

        it('should handle errors with 500', async () => {
            req.body = { email: 'alice@school.com' };
            Teacher.findOne.mockRejectedValue(new Error('fail'));

            await teacherLogIn(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('getTeachers', () => {
        it('should return teachers list without passwords', async () => {
            req.params.id = 'school1';
            const queryMock = {
                populate: jest.fn().mockReturnThis()
            };
            queryMock.then = (resolve) => resolve([{ _doc: { _id: 't1', password: 'hash' } }]);
            Teacher.find.mockReturnValue(queryMock);

            await getTeachers(req, res);

            expect(res.send).toHaveBeenCalledWith([{ _id: 't1', password: undefined }]);
        });

        it('should return message if no teachers found', async () => {
            req.params.id = 'school1';
            const queryMock = {
                populate: jest.fn().mockReturnThis()
            };
            queryMock.then = (resolve) => resolve([]);
            Teacher.find.mockReturnValue(queryMock);

            await getTeachers(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No teachers found" });
        });

        it('should handle errors', async () => {
            req.params.id = 'school1';
            Teacher.find.mockImplementation(() => {
                throw new Error('fail');
            });

            await getTeachers(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('getTeacherDetail', () => {
        it('should return single teacher detail', async () => {
            req.params.id = 't1';
            const queryMock = {
                populate: jest.fn().mockReturnThis()
            };
            queryMock.then = (resolve) => resolve({ _id: 't1', password: 'hash' });
            Teacher.findById.mockReturnValue(queryMock);

            await getTeacherDetail(req, res);

            expect(res.send).toHaveBeenCalledWith(expect.objectContaining({ _id: 't1', password: undefined }));
        });

        it('should return no teacher found if missing', async () => {
            req.params.id = 't1';
            const queryMock = {
                populate: jest.fn().mockReturnThis()
            };
            queryMock.then = (resolve) => resolve(null);
            Teacher.findById.mockReturnValue(queryMock);

            await getTeacherDetail(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No teacher found" });
        });

        it('should handle errors', async () => {
            req.params.id = 't1';
            Teacher.findById.mockImplementation(() => { throw new Error('fail'); });

            await getTeacherDetail(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('updateTeacherSubject', () => {
        it('should update teacher subject and sync subject teacher', async () => {
            req.body = { teacherId: 't1', teachSubject: 'sub1' };
            const updatedTeacher = { _id: 't1', teachSubject: 'sub1' };
            Teacher.findByIdAndUpdate.mockResolvedValue(updatedTeacher);
            Subject.findByIdAndUpdate.mockResolvedValue({});

            await updateTeacherSubject(req, res);

            expect(Teacher.findByIdAndUpdate).toHaveBeenCalledWith('t1', { teachSubject: 'sub1' }, { new: true });
            expect(Subject.findByIdAndUpdate).toHaveBeenCalledWith('sub1', { teacher: 't1' });
            expect(res.send).toHaveBeenCalledWith(updatedTeacher);
        });

        it('should handle errors', async () => {
            req.body = { teacherId: 't1' };
            Teacher.findByIdAndUpdate.mockRejectedValue(new Error('fail'));

            await updateTeacherSubject(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('deleteTeacher', () => {
        it('should delete teacher and unset subject teacher', async () => {
            req.params.id = 't1';
            const deletedTeacher = { _id: 't1' };
            Teacher.findByIdAndDelete.mockResolvedValue(deletedTeacher);
            Subject.updateOne.mockResolvedValue({});

            await deleteTeacher(req, res);

            expect(Subject.updateOne).toHaveBeenCalled();
            expect(res.send).toHaveBeenCalledWith(deletedTeacher);
        });

        it('should handle errors', async () => {
            req.params.id = 't1';
            Teacher.findByIdAndDelete.mockRejectedValue(new Error('fail'));

            await deleteTeacher(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('deleteTeachers', () => {
        it('should delete teachers by school and unset subjects', async () => {
            req.params.id = 'school1';
            const deletionResult = { deletedCount: 2 };
            Teacher.deleteMany.mockResolvedValue(deletionResult);
            Teacher.find.mockResolvedValue([{ _id: 't1' }, { _id: 't2' }]);
            Subject.updateMany.mockResolvedValue({});

            await deleteTeachers(req, res);

            expect(Teacher.deleteMany).toHaveBeenCalledWith({ school: 'school1' });
            expect(res.send).toHaveBeenCalledWith(deletionResult);
        });

        it('should return no teachers found message if deletedCount is 0', async () => {
            req.params.id = 'school1';
            Teacher.deleteMany.mockResolvedValue({ deletedCount: 0 });

            await deleteTeachers(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No teachers found to delete" });
        });

        it('should handle errors', async () => {
            req.params.id = 'school1';
            Teacher.deleteMany.mockRejectedValue(new Error('fail'));

            await deleteTeachers(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('deleteTeachersByClass', () => {
        it('should delete teachers by class and update subjects', async () => {
            req.params.id = 'class1';
            const deletionResult = { deletedCount: 1 };
            Teacher.deleteMany.mockResolvedValue(deletionResult);
            Teacher.find.mockResolvedValue([{ _id: 't1' }]);
            Subject.updateMany.mockResolvedValue({});

            await deleteTeachersByClass(req, res);

            expect(Teacher.deleteMany).toHaveBeenCalledWith({ sclassName: 'class1' });
            expect(res.send).toHaveBeenCalledWith(deletionResult);
        });

        it('should return no teachers found message if deletedCount is 0', async () => {
            req.params.id = 'class1';
            Teacher.deleteMany.mockResolvedValue({ deletedCount: 0 });

            await deleteTeachersByClass(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No teachers found to delete" });
        });

        it('should handle errors', async () => {
            req.params.id = 'class1';
            Teacher.deleteMany.mockRejectedValue(new Error('fail'));

            await deleteTeachersByClass(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('teacherAttendance', () => {
        it('should add attendance if it does not exist for date', async () => {
            req.params.id = 't1';
            req.body = { status: 'Present', date: '2023-01-01' };
            const teacher = {
                attendance: [],
                save: jest.fn().mockResolvedValue({ attendance: [{ status: 'Present' }] })
            };
            Teacher.findById.mockResolvedValue(teacher);

            await teacherAttendance(req, res);

            expect(teacher.attendance.length).toEqual(1);
            expect(res.send).toHaveBeenCalled();
        });

        it('should update attendance if it already exists for date', async () => {
            req.params.id = 't1';
            req.body = { status: 'Absent', date: '2023-01-01' };
            const existingDate = new Date('2023-01-01');
            const teacher = {
                attendance: [{ date: existingDate, status: 'Present' }],
                save: jest.fn().mockResolvedValue({})
            };
            Teacher.findById.mockResolvedValue(teacher);

            await teacherAttendance(req, res);

            expect(teacher.attendance[0].status).toEqual('Absent');
            expect(res.send).toHaveBeenCalled();
        });

        it('should return teacher not found message if teacher does not exist', async () => {
            req.params.id = 't1';
            Teacher.findById.mockResolvedValue(null);

            await teacherAttendance(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: 'Teacher not found' });
        });

        it('should handle errors', async () => {
            req.params.id = 't1';
            Teacher.findById.mockRejectedValue(new Error('fail'));

            await teacherAttendance(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });
});
