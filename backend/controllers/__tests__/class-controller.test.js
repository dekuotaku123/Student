const { sclassCreate, sclassList, getSclassDetail, getSclassStudents, deleteSclass, deleteSclasses } = require('../class-controller');
const Sclass = require('../../models/sclassSchema');
const Student = require('../../models/studentSchema');
const Subject = require('../../models/subjectSchema');
const Teacher = require('../../models/teacherSchema');

jest.mock('../../models/sclassSchema');
jest.mock('../../models/studentSchema');
jest.mock('../../models/subjectSchema');
jest.mock('../../models/teacherSchema');

describe('Class Controller', () => {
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

    describe('sclassCreate', () => {
        it('should create a new class if it does not exist', async () => {
            req.body = { sclassName: '10A', adminID: 'admin123' };
            Sclass.findOne.mockResolvedValue(null);
            const saveMock = jest.fn().mockResolvedValue({ _id: 'class1', sclassName: '10A' });
            Sclass.mockImplementation(() => ({
                save: saveMock
            }));

            await sclassCreate(req, res);

            expect(Sclass.findOne).toHaveBeenCalledWith({ sclassName: '10A', school: 'admin123' });
            expect(saveMock).toHaveBeenCalled();
            expect(res.send).toHaveBeenCalledWith({ _id: 'class1', sclassName: '10A' });
        });

        it('should return a message if class name already exists', async () => {
            req.body = { sclassName: '10A', adminID: 'admin123' };
            Sclass.findOne.mockResolvedValue({ _id: 'class1', sclassName: '10A' });

            await sclassCreate(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: 'Sorry this class name already exists' });
        });

        it('should handle errors with 500 status', async () => {
            req.body = { sclassName: '10A', adminID: 'admin123' };
            Sclass.findOne.mockRejectedValue(new Error('Database error'));

            await sclassCreate(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalled();
        });
    });

    describe('sclassList', () => {
        it('should return list of classes if found', async () => {
            req.params.id = 'school123';
            const mockClasses = [{ _id: 'class1', sclassName: '10A' }];
            Sclass.find.mockResolvedValue(mockClasses);

            await sclassList(req, res);

            expect(res.send).toHaveBeenCalledWith(mockClasses);
        });

        it('should return message if no classes found', async () => {
            req.params.id = 'school123';
            Sclass.find.mockResolvedValue([]);

            await sclassList(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No sclasses found" });
        });

        it('should handle errors with 500', async () => {
            req.params.id = 'school123';
            Sclass.find.mockRejectedValue(new Error('fail'));

            await sclassList(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('getSclassDetail', () => {
        it('should return populated class detail when found', async () => {
            req.params.id = 'class1';
            const populateMock = jest.fn().mockResolvedValue({ _id: 'class1', school: { schoolName: 'School A' } });
            Sclass.findById.mockResolvedValue({
                populate: populateMock
            });

            await getSclassDetail(req, res);

            expect(res.send).toHaveBeenCalledWith(expect.objectContaining({ _id: 'class1' }));
        });

        it('should return message if class not found', async () => {
            req.params.id = 'class1';
            Sclass.findById.mockResolvedValue(null);

            await getSclassDetail(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No class found" });
        });

        it('should handle errors', async () => {
            req.params.id = 'class1';
            Sclass.findById.mockRejectedValue(new Error('fail'));

            await getSclassDetail(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('getSclassStudents', () => {
        it('should return students without passwords', async () => {
            req.params.id = 'class1';
            const students = [{ _doc: { _id: 's1', name: 'John', password: 'secret' } }];
            Student.find.mockResolvedValue(students);

            await getSclassStudents(req, res);

            expect(res.send).toHaveBeenCalledWith([{ _id: 's1', name: 'John', password: undefined }]);
        });

        it('should return message if no students found', async () => {
            req.params.id = 'class1';
            Student.find.mockResolvedValue([]);

            await getSclassStudents(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No students found" });
        });

        it('should handle errors', async () => {
            req.params.id = 'class1';
            Student.find.mockRejectedValue(new Error('fail'));

            await getSclassStudents(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('deleteSclass', () => {
        it('should delete class, students, subjects, and teachers', async () => {
            req.params.id = 'class1';
            const deletedClass = { _id: 'class1' };
            Sclass.findByIdAndDelete.mockResolvedValue(deletedClass);
            Student.deleteMany.mockResolvedValue({});
            Subject.deleteMany.mockResolvedValue({});
            Teacher.deleteMany.mockResolvedValue({});

            await deleteSclass(req, res);

            expect(Student.deleteMany).toHaveBeenCalledWith({ sclassName: 'class1' });
            expect(Subject.deleteMany).toHaveBeenCalledWith({ sclassName: 'class1' });
            expect(Teacher.deleteMany.mock.calls[0][0]).toEqual({ teachSclass: 'class1' });
            expect(res.send).toHaveBeenCalledWith(deletedClass);
        });

        it('should return class not found message if class does not exist', async () => {
            req.params.id = 'class1';
            Sclass.findByIdAndDelete.mockResolvedValue(null);

            await deleteSclass(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "Class not found" });
        });

        it('should handle errors', async () => {
            req.params.id = 'class1';
            Sclass.findByIdAndDelete.mockRejectedValue(new Error('fail'));

            await deleteSclass(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });

    describe('deleteSclasses', () => {
        it('should delete school classes and associated data', async () => {
            req.params.id = 'school1';
            const deletedClasses = { deletedCount: 2 };
            Sclass.deleteMany.mockResolvedValue(deletedClasses);
            Student.deleteMany.mockResolvedValue({});
            Subject.deleteMany.mockResolvedValue({});
            Teacher.deleteMany.mockResolvedValue({});

            await deleteSclasses(req, res);

            expect(Student.deleteMany).toHaveBeenCalledWith({ school: 'school1' });
            expect(Subject.deleteMany).toHaveBeenCalledWith({ school: 'school1' });
            expect(Teacher.deleteMany).toHaveBeenCalledWith({ school: 'school1' });
            expect(res.send).toHaveBeenCalledWith(deletedClasses);
        });

        it('should return message if no classes found to delete', async () => {
            req.params.id = 'school1';
            Sclass.deleteMany.mockResolvedValue({ deletedCount: 0 });

            await deleteSclasses(req, res);

            expect(res.send).toHaveBeenCalledWith({ message: "No classes found to delete" });
        });

        it('should handle errors', async () => {
            req.params.id = 'school1';
            Sclass.deleteMany.mockRejectedValue(new Error('fail'));

            await deleteSclasses(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
        });
    });
});
